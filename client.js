/**
 * dsh-prompt-polish —— Client 半。
 *
 * ✨ 按钮挂 `conversation.input.right`（发送键前），结果条挂 `conversation.composer.dock`
 * （输入框卡片下方）。模块级 store 按 sessionId 保存状态，槽位因会话切换重挂载不丢 original。
 *
 * 红线：locale.register 与样式注入均由 ctx.effect 托管并返回 disposer（窄 catch）。
 * 交互三态与撤销规则见实施文档 §四；禁用规则见 §五（防破坏，不是功能限制）。
 */
window.__ModuleLoader__.load({
  id: 'dsh-prompt-polish',
  factory(require) {
    const React = require('react');
    const h = React.createElement;

    const NS = 'dsh-prompt-polish';
    const ROUTE = '/dsh-prompt-polish/enhance';

    const DICTS = {
      zh: {
        'button.label': '打磨提示词',
        'button.tip.ready': '用会话当前模型改写草稿，使其更清晰',
        'button.tip.empty': '草稿为空，无可优化内容',
        'button.tip.slash': '以 / 开头的是命令，不做改写',
        'button.tip.chips': '草稿包含引用芯片或附件，暂不支持改写',
        'button.tip.loading': '优化中…',
        'bar.done': '已用 {model} 优化',
        'bar.assumptions': '基于 {count} 个假设',
        'bar.assumptions.none': '无假设',
        'bar.clear': '已经很清晰，无需优化',
        'bar.restore': '恢复原文',
        'bar.failed': '优化失败：{reason}。原文未改动',
        'error.noModel': '当前会话没有可用模型',
        'error.timeout': '优化超时（30 秒）',
        'error.inFlight': '已有优化在进行中',
        'error.maxTokens': '输出超长，已截断',
        'error.aborted': '已取消',
        'error.emptyDraft': '草稿为空',
        'error.badResponse': '服务返回异常',
        'error.unknown': '未知错误'
      },
      en: {
        'button.label': 'Polish prompt',
        'button.tip.ready': "Rewrite the draft with the session's current model to make it clearer",
        'button.tip.empty': 'The draft is empty',
        'button.tip.slash': 'A draft starting with / is a command; it is not rewritten',
        'button.tip.chips': 'The draft contains reference chips or attachments; rewriting is not supported',
        'button.tip.loading': 'Optimizing…',
        'bar.done': 'Optimized with {model}',
        'bar.assumptions': '{count} assumptions',
        'bar.assumptions.none': 'No assumptions',
        'bar.clear': 'Already clear, no changes needed',
        'bar.restore': 'Restore original',
        'bar.failed': 'Optimization failed: {reason}. Original untouched',
        'error.noModel': 'No model available in this session',
        'error.timeout': 'Timed out (30 seconds)',
        'error.inFlight': 'An optimization is already running',
        'error.maxTokens': 'Output truncated at the token limit',
        'error.aborted': 'Cancelled',
        'error.emptyDraft': 'The draft is empty',
        'error.badResponse': 'Malformed service response',
        'error.unknown': 'Unknown error'
      }
    };

    /** 服务端错误 code → 本地化文案 key；未列出的透传服务端 message。 */
    const ERROR_KEYS = {
      NO_MODEL: 'error.noModel',
      TIMEOUT: 'error.timeout',
      IN_FLIGHT: 'error.inFlight',
      MAX_TOKENS: 'error.maxTokens',
      ABORTED: 'error.aborted',
      EMPTY_DRAFT: 'error.emptyDraft',
      BAD_RESPONSE: 'error.badResponse'
    };

    const CSS_TEXT = [
      '.dpp-btn{display:inline-flex;align-items:center;justify-content:center;width:28px;height:28px;',
      'padding:0;border-radius:6px;border:1px solid var(--dsw-alias-border-l1);background:transparent;',
      'color:var(--dsw-alias-label-secondary);cursor:pointer;}',
      '.dpp-btn:hover:not(:disabled){background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-primary);}',
      '.dpp-btn:disabled{opacity:0.55;cursor:not-allowed;}',
      '.dpp-spin{animation:dpp-rotate 0.9s linear infinite;}',
      '@keyframes dpp-rotate{to{transform:rotate(360deg);}}',
      '.dpp-bar{display:flex;flex-wrap:wrap;align-items:center;gap:10px;padding:4px 10px;',
      'font-size:12px;color:var(--dsw-alias-label-secondary);}',
      '.dpp-bar-btn{background:none;border:none;padding:2px 4px;font-size:12px;',
      'color:var(--dsw-alias-brand-primary);cursor:pointer;}',
      '.dpp-bar-btn.plain{color:var(--dsw-alias-label-secondary);}',
      '.dpp-bar-btn:hover{text-decoration:underline;}',
      '.dpp-assumptions{flex-basis:100%;margin:2px 0 0 0;padding-left:16px;font-size:12px;',
      'color:var(--dsw-alias-label-secondary);}',
      '.dpp-error{color:var(--dsw-alias-state-error-primary);}'
    ].join('');

    /** 活动翻译函数；apply 阶段绑定（locale.bind 返回随语言切换的实时翻译）。 */
    let t = (key) => key;

    /** 简单 {key} 插值。 */
    function fmt(template, params) {
      return String(template).replace(/\{(\w+)\}/g, (match, key) =>
        params && Object.prototype.hasOwnProperty.call(params, key) ? String(params[key]) : match
      );
    }

    // ---------- 模块级 store：sessionId -> { status, original, written, result, error, controller } ----------
    const IDLE = { status: 'idle' };
    const store = new Map();
    const listeners = new Map();
    /** sessionId -> { draft, rev }：按钮每次渲染记录的最新草稿快照，用于「等待期间被改动」判定。 */
    const latestInput = new Map();

    function stateOf(sessionId) {
      return store.get(sessionId) || IDLE;
    }

    function patch(sessionId, fields) {
      store.set(sessionId, { ...stateOf(sessionId), ...fields });
      const set = listeners.get(sessionId);
      if (set) {
        for (const fn of [...set]) {
          try {
            fn();
          } catch {
            // 订阅者异常不互相影响
          }
        }
      }
    }

    /** 订阅模块级 store 的会话状态；槽位重挂载后仍读到同一份（original 不丢）。 */
    function usePolishState(sessionId) {
      const [version, setVersion] = React.useState(0);
      React.useEffect(() => {
        if (!sessionId) return undefined;
        const bump = () => setVersion((v) => v + 1);
        let set = listeners.get(sessionId);
        if (!set) {
          set = new Set();
          listeners.set(sessionId, set);
        }
        set.add(bump);
        return () => {
          set.delete(bump);
        };
      }, [sessionId]);
      return stateOf(sessionId);
    }

    /**
     * 发起一次优化请求并按 §4.4 落状态：
     * - 响应到达时草稿已被用户改动 → 放弃，不覆盖；
     * - prompt.trim() === 原文.trim() → 已清晰，不替换；
     * - 成功 → setDraft(prompt)，记录 written 供撤销与「继续打字即失效」判定；
     * - 失败 → 原文一字不动，结果条显示原因。
     */
    async function runEnhance(sessionId, original, signal, inputActions) {
      try {
        const response = await fetch(ROUTE, {
          method: 'POST',
          headers: { 'content-type': 'application/json' },
          body: JSON.stringify({ text: original, sessionId }),
          signal
        });
        let data = null;
        try {
          data = await response.json();
        } catch {
          data = null;
        }
        if (!data || typeof data !== 'object') throw new Error(t('error.badResponse'));
        if (!data.ok) {
          const code = data?.error?.code;
          const key = code ? ERROR_KEYS[code] : undefined;
          throw new Error(key ? t(key) : String(data?.error?.message || t('error.unknown')));
        }
        const prompt = typeof data.prompt === 'string' ? data.prompt : '';
        const assumptions = Array.isArray(data.assumptions)
          ? data.assumptions.filter((item) => typeof item === 'string')
          : [];
        const latest = latestInput.get(sessionId);
        if (!latest || latest.draft !== original) {
          patch(sessionId, { status: 'idle', controller: null });
          return;
        }
        if (prompt.trim() === original.trim()) {
          patch(sessionId, { status: 'already-clear', written: null, result: null, error: null, controller: null });
          return;
        }
        inputActions.setDraft(prompt);
        patch(sessionId, {
          status: 'done',
          written: prompt,
          result: { assumptions, model: String(data.model || '') },
          error: null,
          controller: null
        });
      } catch (error) {
        if (signal && signal.aborted) {
          // 卸载 / 切会话 / 组件放弃：静默复位
          patch(sessionId, { status: 'idle', controller: null });
          return;
        }
        patch(sessionId, { status: 'failed', error: error?.message || String(error), controller: null });
      }
    }

    function SparkleIcon() {
      return h(
        'svg',
        { viewBox: '0 0 16 16', width: 18, height: 18, 'aria-hidden': true, style: { display: 'block' } },
        h('path', { d: 'M7 3.6C7.9 7.2 8.8 8.1 12.4 9C8.8 9.9 7.9 10.8 7 14.4C6.1 10.8 5.2 9.9 1.6 9C5.2 9.9 6.1 8.1 7 3.6Z', fill: 'url(#dpp-grad)' }),
        h('path', { d: 'M12.9 0.8C13.4 2.9 13.9 3.4 16 3.9C13.9 4.4 13.4 4.9 12.9 7C12.4 4.9 11.9 4.4 9.8 3.9C11.9 3.4 12.4 2.9 12.9 0.8Z', fill: 'url(#dpp-grad)' }),
        h('path', { d: 'M13.6 10.9C13.95 12.25 14.3 12.6 15.6 12.9C14.3 13.2 13.95 13.55 13.6 14.9C13.25 13.55 12.93 13.2 11.6 12.9C12.93 12.6 13.25 12.23 13.6 10.9Z', fill: 'url(#dpp-grad)' }),
        h(
          'defs',
          null,
          h(
            'linearGradient',
            { id: 'dpp-grad', x1: '3', y1: '4', x2: '14', y2: '12', gradientUnits: 'userSpaceOnUse' },
            h('stop', { stopColor: '#67C7FE' }),
            h('stop', { offset: '1', stopColor: '#3F77D8' })
          )
        )
      );
    }

    /** ✨ 按钮：禁用规则 = 空草稿 / `/` 开头 / 含芯片或附件 / 请求中（§4.2）。 */
    function PolishButton(props) {
      const useInput = props.useInput;
      const inputActions = props.inputActions;
      const sessionId = props.sessionId;
      const draft = useInput((s) => s.draft);
      const draftRev = useInput((s) => s.draftRev);
      const chipCount = useInput((s) => s.occurrences.length);
      const attachCount = useInput((s) => s.attachmentIds.length);
      const state = usePolishState(sessionId);
      const loading = state.status === 'loading';

      // 每次渲染记录最新草稿快照（请求完成时判定草稿是否被动过）
      React.useEffect(() => {
        if (sessionId) latestInput.set(sessionId, { draft, rev: draftRev });
      });

      // 卸载 / 切会话：取消在途请求
      React.useEffect(() => {
        return () => {
          const current = store.get(sessionId);
          if (current && current.status === 'loading' && current.controller) {
            try {
              current.controller.abort();
            } catch {
              // 已中止则忽略
            }
          }
        };
      }, [sessionId]);

      const trimmed = draft.trim();
      let tip = null;
      if (trimmed.length === 0) tip = t('button.tip.empty');
      else if (draft.startsWith('/')) tip = t('button.tip.slash');
      else if (chipCount > 0 || attachCount > 0) tip = t('button.tip.chips');
      else if (loading) tip = t('button.tip.loading');
      const disabled = tip !== null;

      const onClick = () => {
        if (disabled || !sessionId) return;
        latestInput.set(sessionId, { draft, rev: draftRev });
        const controller = new AbortController();
        patch(sessionId, { status: 'loading', original: draft, written: null, result: null, error: null, controller });
        void runEnhance(sessionId, draft, controller.signal, inputActions);
      };

      return h(
        'button',
        {
          type: 'button',
          className: 'dpp-btn',
          onClick,
          disabled,
          title: tip || t('button.tip.ready'),
          'aria-label': t('button.label')
        },
        h('span', { className: loading ? 'dpp-spin' : undefined, style: { display: 'flex' } }, h(SparkleIcon))
      );
    }

    /**
     * 结果条三态（§4.3）。可见性由「当前草稿 vs 我们写入/捕获的文本」推导：
     * 用户继续打字 → 草稿不再等于 written/original → 结果条消失、撤销失效。
     */
    function ResultBar(props) {
      const useInput = props.useInput;
      const inputActions = props.inputActions;
      const sessionId = props.sessionId;
      const draft = useInput((s) => s.draft);
      const state = usePolishState(sessionId);
      const [open, setOpen] = React.useState(false);

      if (!sessionId) return null;
      const { status, original, written, result, error } = state;
      const visible =
        (status === 'done' && written !== null && draft === written) ||
        ((status === 'already-clear' || status === 'failed') && draft === original);
      if (!visible) return null;

      if (status === 'done') {
        const assumptions = result?.assumptions || [];
        return h(
          'div',
          { className: 'dpp-bar' },
          h('span', null, fmt(t('bar.done'), { model: result?.model || '' })),
          assumptions.length > 0
            ? h(
                'button',
                { type: 'button', className: 'dpp-bar-btn plain', onClick: () => setOpen(!open) },
                `${fmt(t('bar.assumptions'), { count: assumptions.length })} ${open ? '▴' : '▾'}`
              )
            : h('span', null, t('bar.assumptions.none')),
          h(
            'button',
            { type: 'button', className: 'dpp-bar-btn', onClick: () => inputActions.setDraft(original) },
            t('bar.restore')
          ),
          open
            ? h(
                'ul',
                { className: 'dpp-assumptions' },
                assumptions.map((item, index) => h('li', { key: index }, item))
              )
            : null
        );
      }
      if (status === 'already-clear') {
        return h('div', { className: 'dpp-bar' }, h('span', null, t('bar.clear')));
      }
      return h(
        'div',
        { className: 'dpp-bar' },
        h('span', { className: 'dpp-error' }, fmt(t('bar.failed'), { reason: error || t('error.unknown') }))
      );
    }

    return {
      inject: ['slots', 'locale'],
      apply(ctx) {
        // 红线：locale.register 由 ctx.effect 托管 + 窄 catch（dsh-session-clean Issue #1 教训）。
        ctx.effect(() => {
          try {
            let dispose = null;
            try {
              dispose = ctx.locale.register(NS, DICTS);
            } catch {
              // 个别版本只接受逐语言注册：退回第二签名
              const disposeZh = ctx.locale.register(NS, 'zh', DICTS.zh);
              const disposeEn = ctx.locale.register(NS, 'en', DICTS.en);
              dispose = () => {
                disposeZh();
                disposeEn();
              };
            }
            return () => {
              try {
                if (dispose) dispose();
              } catch {
                // 已拆除则忽略
              }
            };
          } catch (error) {
            console.warn('[dsh-prompt-polish] locale register failed:', error);
            return undefined;
          }
        });

        // 样式：一次性注入 <style>，卸载即拆除。
        ctx.effect(() => {
          const style = document.createElement('style');
          style.setAttribute('data-dsh-prompt-polish', '');
          style.textContent = CSS_TEXT;
          document.head.appendChild(style);
          return () => {
            style.remove();
          };
        });

        try {
          t = ctx.locale.bind(NS);
        } catch (error) {
          // bind 失败时回退到内置中文文案，避免槽位崩溃
          console.warn('[dsh-prompt-polish] locale bind failed, falling back to zh:', error);
          t = (key) => DICTS.zh[key] || key;
        }

        ctx.slots.inject('conversation.input.right', () =>
          ctx.slots.register({ name: 'conversation.input.right', id: 'prompt-polish', order: 0 }, PolishButton)
        );
        ctx.slots.inject('conversation.composer.dock', () =>
          ctx.slots.register({ name: 'conversation.composer.dock', id: 'prompt-polish-result', order: 2 }, ResultBar)
        );
      }
    };
  }
});
