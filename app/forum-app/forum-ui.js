/**
 * 论坛UI管理器 v2.0
 * - 支持分板块的论坛结构 羽三妄修改
 * - 实现了 首页 -> 板块 -> 帖子列表 -> 帖子详情 的层级浏览
 * - 重构了数据解析和UI渲染逻辑
 */
class ForumUI {
  constructor() {
    this.currentView = 'homepage'; // 'homepage', 'section', 'threadDetail'
    this.currentSection = null;    // 当前浏览的板块名称
    this.currentThreadId = null;
    this.clickHandler = null;
    this.subReplyEventsbound = false;
    this.likeClickHandler = null;
    // 点赞数据存储 - 格式: { threadId: { likes: number, isLiked: boolean }, ... }
    this.likesData = {};
    // 回复点赞数据存储 - 格式: { replyId: { likes: number, isLiked: boolean }, ... }
    this.replyLikesData = {};

    // 头像颜色数组
    this.avatarColors = [
      'var(--avatar-gradient-1)', // 原有粉色渐变
      'var(--avatar-color-1)', // #b28cb9
      'var(--avatar-color-2)', // #e2b3d4
      'var(--avatar-color-3)', // #f7d1e6
      'var(--avatar-color-4)', // #d49ec2
      'var(--avatar-color-5)', // #f3c6d7
      'var(--avatar-color-6)', // #ec97b7
      'var(--avatar-color-7)', // #d66a88
      'var(--avatar-color-8)', // #b74d66
      'var(--avatar-color-9)', // #e3d6a7
      'var(--avatar-color-10)', // #c8ac6d
      'var(--avatar-color-11)', // #a0d8e1
      'var(--avatar-color-12)', // #2e8b9b
      'var(--avatar-color-13)', // #1a6369
      'var(--avatar-color-14)', // #0e3d45
      'var(--avatar-color-15)', // #6ba1e1
      'var(--avatar-color-16)', // #1f5e8d
      'var(--avatar-color-17)', // #b7d3a8
      'var(--avatar-color-18)', // #3e7b41
      'var(--avatar-color-19)', // #f9e79f
      'var(--avatar-color-20)', // #a3b4e2
    ];

    this.init();
  }

  init() {
    console.log('[Forum UI v2.0] 论坛UI管理器初始化');
  }

  /**
   * 基于用户名生成稳定的哈希值
   */
  hashUsername(username) {
    let hash = 0;
    if (typeof username !== 'string' || username.length === 0) return hash;
    for (let i = 0; i < username.length; i++) {
      const char = username.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash; // 转换为32位整数
    }
    return Math.abs(hash);
  }

  /**
   * 根据用户名获取头像颜色
   */
  getAvatarColor(username) {
    const hash = this.hashUsername(username);
    const colorIndex = hash % this.avatarColors.length;
    return this.avatarColors[colorIndex];
  }

  /**
   * 生成带颜色的头像HTML
   */
  generateAvatarHTML(username, size = '') {
    const color = this.getAvatarColor(username);
    const sizeClass = size ? ` ${size}` : '';
    const initial = (typeof username === 'string' && username.length > 0) ? username[0] : '?';
    return `<div class="author-avatar${sizeClass}" style="background: ${color}">${initial}</div>`;
  }

  /**
   * HTML转义函数
   */
  escapeHtml(text) {
    if (typeof text !== 'string') return '';
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  /**
   * V2.0 重构: 从消息中实时解析完整的论坛数据（包括结构和帖子）
   */
  parseForumData() {
    const forumData = {
      structure: null,
      postsBySection: {},
      allThreads: [],
      allReplies: {}
    };

    try {
      if (!window.mobileContextEditor) throw new Error("上下文编辑器未加载");

      const chatData = window.mobileContextEditor.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) {
        return forumData;
      }

      const content = chatData.messages[0].mes || '';

      // 1. 解析论坛结构
      const structureRegex = /<!-- FORUM_STRUCTURE_START -->([\s\S]*?)<!-- FORUM_STRUCTURE_END -->/;
      const structureMatch = content.match(structureRegex);
      if (structureMatch && structureMatch[1]) {
        const structureText = structureMatch[1];
        const infoRegex = /\[论坛信息\|名称=([^|]+)\|简介=([^\]]+)\]/;
        const sectionsRegex = /\[板块列表\|([^\]]+)\]/;
        const infoMatch = structureText.match(infoRegex);
        const sectionsMatch = structureText.match(sectionsRegex);

        if (infoMatch && sectionsMatch) {
          forumData.structure = {
            name: infoMatch[1].trim(),
            description: infoMatch[2].trim(),
            sections: sectionsMatch[1].split(',').map(s => {
              const parts = s.split(':');
              return { name: parts[0]?.trim(), description: parts[1]?.trim() || '' };
            }).filter(s => s.name)
          };
        }
      }

      // 2. 解析帖子和回复
      const contentRegex = /<!-- FORUM_CONTENT_START -->([\s\S]*?)<!-- FORUM_CONTENT_END -->/;
      const contentMatch = content.match(contentRegex);
      if (contentMatch && contentMatch[1]) {
        const forumContent = contentMatch[1];
        // V2.0 更新: 新的标题格式 [标题|板块名称|发帖人昵称|帖子id|标题内容|帖子详情内容]
        const titleRegex = /\[标题\|([^|]+)\|([^|]+)\|([^|]+)\|([^|]+)\|([^\]]+)\]/g;
        const replyRegex = /\[回复\|([^|]+)\|([^|]+)\|([^\]]+)\]/g;

        let match;
        while ((match = titleRegex.exec(forumContent)) !== null) {
          const thread = {
            section: match[1].trim(),
            author: match[2].trim(),
            id: match[3].trim(),
            title: match[4].trim(),
            content: match[5].trim(),
            replies: [],
            timestamp: new Date().toLocaleString(),
          };
          forumData.allThreads.push(thread);
          if (!forumData.postsBySection[thread.section]) {
            forumData.postsBySection[thread.section] = [];
          }
          forumData.postsBySection[thread.section].push(thread);
          forumData.allReplies[thread.id] = [];
        }

        while ((match = replyRegex.exec(forumContent)) !== null) {
          const reply = {
            id: `reply_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
            threadId: match[2].trim(),
            author: match[1].trim(),
            content: match[3].trim(),
            timestamp: new Date().toLocaleString(),
            type: 'reply',
            subReplies: [],
          };
          if (forumData.allReplies[reply.threadId]) {
            forumData.allReplies[reply.threadId].push(reply);
          }
        }

        forumData.allThreads.forEach(thread => {
          thread.replies = forumData.allReplies[thread.id] || [];
        });
      }

      console.log('[Forum UI v2.0] 解析完成:', forumData);
      return forumData;

    } catch (error) {
      console.error('[Forum UI v2.0] 解析论坛数据失败:', error);
      return forumData;
    }
  }

  /**
   * V2.0 重构: 获取论坛主界面HTML
   */
  getForumMainHTML() {
    // 每次进入应用都重置视图到首页
    this.currentView = 'homepage';
    this.currentSection = null;
    this.currentThreadId = null;

    return `
      <div class="forum-app">
        <div class="forum-content" id="forum-content">
          ${this.renderHomepage()}
        </div>
        <div class="post-dialog" id="post-dialog" style="display: none;">
          ${this.getPostDialogHTML()}
        </div>
      </div>
    `;
  }

  /**
   * V2.0 新增: 渲染论坛首页
   */
  renderHomepage() {
    const forumData = this.parseForumData();

    if (!forumData.structure) {
      return `
        <div class="empty-state">
            <div class="empty-icon">🏗️</div>
            <div class="empty-text">论坛正在建设中...</div>
            <div class="empty-hint">请点击“立即生成”按钮初始化论坛结构。</div>
<button class="generate-forum-btn" id="init-forum-btn" onclick="window.forumUI.handleInitForumClick(this)">
    <span class="btn-icon">✨</span>
    <span class="btn-text">立即生成</span>
</button>
        </div>
      `;
    }

    const sectionsHTML = forumData.structure.sections.map(section => `
      <div class="section-item" data-section-name="${this.escapeHtml(section.name)}">
        <div class="section-icon">📁</div>
        <div class="section-info">
          <div class="section-name">${this.escapeHtml(section.name)}</div>
          <div class="section-description">${this.escapeHtml(section.description)}</div>
        </div>
        <div class="section-arrow">›</div>
      </div>
    `).join('');

    return `
      <div class="forum-homepage">
        <div class="forum-header">
          <h1>${this.escapeHtml(forumData.structure.name)}</h1>
          <p>${this.escapeHtml(forumData.structure.description)}</p>
        </div>
        <div class="sections-list">
          ${sectionsHTML}
        </div>
      </div>
      <style>
        .forum-homepage { padding: 12px; }
        .forum-header { text-align: center; margin-bottom: 20px; color: var(--text-primary); }
        .forum-header h1 { font-size: 22px; margin: 0 0 8px; }
        .forum-header p { font-size: 14px; color: var(--text-secondary); margin: 0; }
        .sections-list { display: flex; flex-direction: column; gap: 10px; }
        .section-item { display: flex; align-items: center; background: var(--card-bg); border-radius: 12px; padding: 15px; cursor: pointer; border: 1px solid var(--border-color); box-shadow: 0 2px 10px var(--shadow-color); transition: all 0.2s ease; }
        .section-item:hover { transform: scale(1.02); box-shadow: 0 5px 15px var(--shadow-color); border-color: var(--accent-pink); }
        .section-icon { font-size: 24px; margin-right: 15px; color: var(--accent-gold); }
        .section-info { flex: 1; min-width: 0; }
        .section-name { font-size: 16px; font-weight: 600; color: var(--text-primary); margin-bottom: 4px; }
        .section-description { font-size: 13px; color: var(--text-secondary); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
        .section-arrow { font-size: 20px; color: var(--text-light); }
      </style>
    `;
  }



  /**
   * V2.0 新增: 动态添加CSS旋转动画
   */
  addSpinAnimation() {
    const styleId = 'forum-ui-spin-animation';
    if (document.getElementById(styleId)) return; // 避免重复添加

    const style = document.createElement('style');
    style.id = styleId;
    style.textContent = `
      @keyframes spin {
        from { transform: rotate(0deg); }
        to { transform: rotate(360deg); }
      }
    `;
    document.head.appendChild(style);
  }


  /**
   * V2.0 新增: 处理首页“立即生成”按钮的点击事件
   */
  async handleInitForumClick(buttonElement) {
    if (!buttonElement) return;

    // 1. 立即提供视觉反馈
    buttonElement.disabled = true;
    buttonElement.innerHTML = `
      <span class="btn-icon" style="animation: spin 1s linear infinite;">⚙️</span>
      <span class="btn-text">生成中...</span>
    `;
    this.addSpinAnimation(); // 注入spin动画的CSS

    try {
      if (window.forumManager) {
        // 2. 调用后台逻辑执行生成
        const success = await window.forumManager.generateForumContent(true);

        // 3. 根据结果更新UI
        if (success) {
          // 如果成功，Manager会保存数据，我们只需要刷新UI即可
          // 刷新会重新渲染整个页面，加载按钮自然消失
          this.refreshForum();
        } else {
          // 如果失败，恢复按钮状态
          throw new Error("AI未能生成有效的论坛结构。");
        }
      } else {
        throw new Error("论坛管理器未加载。");
      }
    } catch (error) {
      console.error("[Forum UI] 初始化论坛失败:", error);
      if (window.showMobileToast) {
        window.showMobileToast(`生成失败: ${error.message}`, 'error');
      }
      // 恢复按钮状态
      buttonElement.disabled = false;
      buttonElement.innerHTML = `
        <span class="btn-icon">✨</span>
        <span class="btn-text">重试生成</span>
      `;
    }
  }





  /**
   * V2.0 新增: 渲染指定板块的帖子列表
   */
  renderSection(sectionName) {
    const forumData = this.parseForumData();
    const threads = forumData.postsBySection[sectionName] || [];

    if (threads.length === 0) {
      return `
        <div class="empty-state">
            <div class="empty-icon">📂</div>
            <div class="empty-text">【${this.escapeHtml(sectionName)}】板块暂无帖子</div>
            <div class="empty-hint">点击“生成内容”为该板块创建讨论。</div>
            <button class="generate-forum-btn" onclick="window.forumManager.generateForumContent(true, '${this.escapeHtml(sectionName)}')">为此板块生成内容</button>
        </div>
      `;
    }

    const threadsHTML = threads.map(thread => this.renderSingleThread(thread)).join('');

    return `<div class="thread-list">${threadsHTML}</div>`;
  }

  /**
   * V2.0 新增: 渲染单个帖子项 (用于列表)
   */
  renderSingleThread(thread) {
    return `
      <div class="thread-item" data-thread-id="${this.escapeHtml(thread.id)}" data-section-name="${this.escapeHtml(thread.section)}">
        <div class="thread-header">
            ${this.generateAvatarHTML(thread.author)}
            <div class="thread-author">
                <div class="author-name">${this.escapeHtml(thread.author)}</div>
            </div>
            <div class="thread-id">ID: ${this.escapeHtml(thread.id)}</div>
            <button class="delete-btn forum-delete-btn" data-thread-id="${this.escapeHtml(thread.id)}" title="删除帖子">删除</button>
        </div>
        <div class="post-content">
            <h2 class="thread-title">${this.escapeHtml(thread.title)}</h2>
            <div class="thread-content">${this.formatContent(thread.content)}</div>
        </div>
        <div class="thread-stats">
            <div class="thread-actions">
                <button class="action-btn like-btn" data-thread-id="${thread.id}">
                    <i class="${this.getLikeIconClass(thread.id)} fa-heart"></i> ${this.getLikeCount(thread.id)}
                </button>
                <button class="action-btn"><i class="far fa-comment-dots"></i> ${thread.replies.length}</button>
            </div>
        </div>
      </div>
    `;
  }

  getThreadListHTML() {
    // V2.0: 默认显示首页
    return this.renderHomepage();
  }

  getCurrentForumData() {
    // 旧的逻辑，现在统一由 parseForumData 处理
    const data = this.parseForumData();
    return {
      threads: data.allThreads,
      replies: data.allReplies
    };
  }

  getThreadDetailHTML(threadId, sectionName) {
    const forumData = this.parseForumData();
    const thread = forumData.allThreads.find(t => t.id === threadId);
    if (!thread) return '<div class="error">帖子不存在</div>';

    const replies = forumData.allReplies[threadId] || [];

    return `
      <div class="thread-detail">
        <div class="detail-header" style="padding: 8px; border-bottom: 1px solid var(--border-color);">
            <button class="back-to-section-btn" data-section-name="${this.escapeHtml(sectionName)}">‹ 返回【${this.escapeHtml(sectionName)}】</button>
        </div>
        <div class="main-post">
          <div class="post-header">
              ${this.generateAvatarHTML(thread.author, 'large')}
              <div class="author-info">
                  <span class="author-name">${this.escapeHtml(thread.author)}</span>
              </div>
          </div>
          <h2 class="post-title">${this.escapeHtml(thread.title)}</h2>
          <div class="post-meta">
              <span class="thread-id">ID: ${this.escapeHtml(thread.id)}</span>
          </div>
          <div class="post-full-content">${this.formatContent(thread.content)}</div>
          <div class="post-actions">
              <button class="action-btn like-btn" data-thread-id="${thread.id}">
                  <i class="${this.getLikeIconClass(thread.id)} fa-heart"></i> ${this.getLikeCount(thread.id)}
              </button>
              <button class="action-btn"><i class="far fa-comment-dots"></i> ${replies.length}</button>
                  <button class="action-btn forward-btn" data-thread-id="${this.escapeHtml(thread.id)}" title="转发">
                      <i class="fas fa-share"></i> 转发
                  </button>
          </div>
        </div>
        <div class="reply-list">
            <div class="reply-header"><h4>全部回复 (${replies.length})</h4></div>
            ${this.getRepliesHTML(replies)}
        </div>
        <div class="comment-input-bar">
            <input type="text" class="reply-input" id="reply-input" placeholder="留下你的想法吧">
            <button class="action-btn submit-reply-btn" id="submit-reply-btn" style="color: var(--accent-pink); font-size: 16px;"><i class="fas fa-paper-plane"></i></button>
        </div>
      </div>
      <style>.back-to-section-btn { background: none; border: none; color: var(--text-secondary); cursor: pointer; font-size: 14px; }</style>
    `;
  }

  getPostDialogHTML() {
    return `
        <div class="dialog-overlay" id="dialog-overlay"></div>
        <div class="dialog-content">
            <div class="dialog-header"><h3>发新帖</h3><button class="close-btn" id="close-dialog-btn">×</button></div>
            <div class="dialog-body">
                <input type="text" class="post-title-input" id="post-title" placeholder="请输入帖子标题...">
                <textarea class="post-content-input" id="post-content" placeholder="分享你的想法..."></textarea>
            </div>
            <div class="dialog-footer">
                <button class="cancel-btn" id="cancel-post-btn">取消</button>
                <button class="submit-btn" id="submit-post-btn">✈</button>
            </div>
        </div>
      `;
  }

  getRepliesHTML(replies) {
    if (replies.length === 0) {
      return `<div class="no-replies"><div class="no-replies-icon">💭</div><div class="no-replies-text">暂无回复，来抢沙发吧～</div></div>`;
    }
    return replies.map((reply, index) => {
      const floorNumber = index + 2;
      return `
            <div class="reply-item" data-floor="${floorNumber}" data-reply-id="${reply.id}">
                <div class="reply-header">
                    <div class="reply-author">
                        ${this.generateAvatarHTML(reply.author)}
                        <div class="author-info">
                            <span class="author-name">${this.escapeHtml(reply.author)}</span>
                            <span class="reply-time">${reply.timestamp}</span>
                        </div>
                    </div>
                    <div class="reply-meta"><span class="floor-number">${floorNumber}楼</span></div>
                </div>
                <div class="reply-content">${this.formatContent(reply.content)}</div>
                <div class="reply-actions">
                    <button class="action-btn like-reply" data-reply-id="${reply.id}"><i class="${this.getReplyLikeIconClass(reply.id)} fa-heart"></i> ${this.getReplyLikeCount(reply.id)}</button>
                    <button class="action-btn reply-to-reply" data-reply-to="${this.escapeHtml(reply.author)}" data-floor="${floorNumber}" data-reply-id="${reply.id}"><i class="fas fa-reply"></i> 回复</button>
                    <button class="action-btn forward-btn" data-thread-id="${reply.threadId}" data-reply-id="${reply.id}" title="转发">
                      <i class="fas fa-share"></i> 转发
                    </button>
                </div>
                ${this.getSubRepliesHTML(reply.subReplies || [], floorNumber)}
                <div class="sub-reply-input-container" id="sub-reply-input-${reply.id}" style="display: none;">
                    <div class="sub-reply-input-box">
                        <div class="sub-reply-target">回复 ${this.escapeHtml(reply.author)}:</div>
                        <textarea class="sub-reply-input" placeholder="写下你的回复..." rows="2"></textarea>
                        <div class="sub-reply-actions">
                            <button class="cancel-sub-reply-btn" data-reply-id="${reply.id}">取消</button>
                            <button class="submit-sub-reply-btn" data-reply-id="${reply.id}" data-parent-floor="${floorNumber}" data-parent-author="${this.escapeHtml(reply.author)}">✈</button>
                        </div>
                    </div>
                </div>
            </div>`;
    }).join('');
  }

  getSubRepliesHTML(subReplies, parentFloor) {
    if (!subReplies || subReplies.length === 0) return '';
    return `
        <div class="sub-replies-container">
            <div class="sub-replies-header"><span class="sub-replies-count">${subReplies.length} 条回复</span></div>
            <div class="sub-replies-list">
                ${subReplies.map(subReply => `
                    <div class="sub-reply-item" data-sub-reply-id="${subReply.id}">
                        <div class="sub-reply-author">
                            ${this.generateAvatarHTML(subReply.author, 'small')}
                            <span class="author-name">${this.escapeHtml(subReply.author)}</span>
                            <span class="sub-reply-time">${subReply.timestamp}</span>
                        </div>
                        <div class="sub-reply-content">${this.formatContent(subReply.content)}</div>
                        <div class="sub-reply-actions">
                            <button class="action-btn like-sub-reply">👍 ${Math.floor(Math.random() * 5)}</button>
                            <button class="action-btn reply-to-sub-reply" data-reply-to="${this.escapeHtml(subReply.author)}" data-parent-floor="${parentFloor}">回复</button>
                        </div>
                    </div>`).join('')}
            </div>
        </div>`;
  }

  /**
   * V2.1 修改: 格式化内容
   * - 支持安全地显示 <img> 标签
   * - 保留原有的表情、@ 和换行符处理
   */
  formatContent(content) {
    if (!content || typeof content !== 'string') {
      return '';
    }

    // 1. 首先，默认对所有内容进行HTML转义，防止XSS攻击
    let safeContent = this.escapeHtml(content);

    // 2. 处理表情包、@用户等特殊文本格式
    safeContent = safeContent.replace(/表情:\s*([^,\s<]+)/g, '<span class="emoji-placeholder">[$1]</span>');
    safeContent = safeContent.replace(/@([^\s<]+)/g, '<span class="mention">@$1</span>');

    // 3. 将换行符转换成 <br> 标签
    safeContent = safeContent.replace(/\n/g, '<br>');

    // 4. 选择性地“复活”被转义的 <img> 标签
    // 正则表达式会匹配 &lt;img ... &gt;
    const imgRegex = /&lt;img\s+([^&]*?)&gt;/gi;
    safeContent = safeContent.replace(imgRegex, (match, attributes) => {
      // 将转义的属性引号 &quot; 还原为 "
      const cleanAttributes = attributes.replace(/&quot;/g, '"');

      // 验证 src 属性是否安全 (防止 javascript: 等伪协议)
      const srcMatch = cleanAttributes.match(/src="([^"]+)"/);
      if (srcMatch && srcMatch[1]) {
        const url = srcMatch[1];
        if (url.startsWith('http:') || url.startsWith('https:') || url.startsWith('data:') || url.startsWith('/')) {
          // 是一个安全的URL，还原整个 <img> 标签
          // 并添加一些统一的样式，确保图片显示正常
          return `<img ${cleanAttributes} style="max-width: 100%; height: auto; border-radius: 8px; margin-top: 8px; display: block;" loading="lazy">`;
        }
      }

      // 如果src不安全或找不到，则不渲染该图片，返回空字符串
      return '';
    });

    return safeContent;
  }

  bindEvents() {
    if (this.clickHandler) document.removeEventListener('click', this.clickHandler);
    this.clickHandler = e => {
      const forumContent = document.getElementById('forum-content');
      if (!forumContent || !forumContent.contains(e.target)) return;

      // V2.0 新增: 板块点击
      const sectionItem = e.target.closest('.section-item');
      if (sectionItem) {
        this.showSection(sectionItem.dataset.sectionName);
        return;
      }

      // V2.0 新增: 帖子详情页返回按钮
      const backBtn = e.target.closest('.back-to-section-btn');
      if (backBtn) {
        this.showSection(backBtn.dataset.sectionName);
        return;
      }

      // 原有逻辑
      const deleteBtn = e.target.closest('.forum-delete-btn');
      if (deleteBtn) {
        e.preventDefault(); e.stopPropagation();
        this.deleteThread(deleteBtn.dataset.threadId);
        return;
      }

      const threadItem = e.target.closest('.thread-item');
      if (threadItem) {
        this.showThreadDetail(threadItem.dataset.threadId, threadItem.dataset.sectionName);
        return;
      }
    };
    // --- 转发代码 ---
    if (this.forwardClickHandler) document.removeEventListener('click', this.forwardClickHandler);
    this.forwardClickHandler = e => {
      const forwardBtn = e.target.closest('.forward-btn');
      if (forwardBtn) {
        console.log('✅ 转发按钮被点击！', forwardBtn);
        e.preventDefault();
        e.stopPropagation();
        const threadId = forwardBtn.dataset.threadId;
        const replyId = forwardBtn.dataset.replyId; // 如果是回复，则有此ID
        this.showForwardContactList(threadId, replyId);
      }
    };
    document.addEventListener('click', this.forwardClickHandler);
    document.addEventListener('click', this.clickHandler);
    this.bindDialogEvents();
    this.bindSubReplyEvents();
    this.bindMainReplyEvents();
    this.bindLikeEvents();
  }

  bindDialogEvents() {
    const dialog = document.getElementById('post-dialog');
    if (!dialog) return;
    const closeBtn = dialog.querySelector('#close-dialog-btn');
    const cancelBtn = dialog.querySelector('#cancel-post-btn');
    const overlay = dialog.querySelector('#dialog-overlay');
    const submitBtn = dialog.querySelector('#submit-post-btn');
    const closeDialog = () => this.hidePostDialog();
    if (closeBtn) closeBtn.addEventListener('click', closeDialog);
    if (cancelBtn) cancelBtn.addEventListener('click', closeDialog);
    if (overlay) overlay.addEventListener('click', closeDialog);
    if (submitBtn) submitBtn.addEventListener('click', () => this.submitNewPost());
  }

  showSection(sectionName) {
    this.currentView = 'section';
    this.currentSection = sectionName;
    if (window.mobilePhone) {
      window.mobilePhone.pushAppState({ app: 'forum', view: 'section', sectionName: sectionName, title: `板块: ${sectionName}` });
    }
    const forumContent = document.getElementById('forum-content');
    if (forumContent) {
      forumContent.innerHTML = this.renderSection(sectionName);
    }
  }

  showThreadDetail(threadId, sectionName) {
    this.currentThreadId = threadId;
    this.currentView = 'threadDetail';
    this.currentSection = sectionName; // V2.0: 记录当前板块
    if (window.mobilePhone) {
      window.mobilePhone.pushAppState({ app: 'forum', view: 'threadDetail', sectionName: sectionName, threadId: threadId, title: '帖子详情' });
    }
    const forumContent = document.getElementById('forum-content');
    if (forumContent) {
      forumContent.innerHTML = this.getThreadDetailHTML(threadId, sectionName);
      this.bindReplyEvents();
    }
  }

  bindReplyEvents() {
    // This can be used to bind events specific to the detail view if needed
  }

  bindLikeEvents() {
    if (this.likeClickHandler) document.removeEventListener('click', this.likeClickHandler);
    this.likeClickHandler = e => {
      const likeBtn = e.target.closest('.like-btn[data-thread-id]');
      if (likeBtn) {
        e.preventDefault(); e.stopPropagation();
        this.toggleThreadLike(likeBtn.dataset.threadId);
      }
      const likeReplyBtn = e.target.closest('.like-reply[data-reply-id]');
      if (likeReplyBtn) {
        e.preventDefault(); e.stopPropagation();
        this.toggleReplyLike(likeReplyBtn.dataset.replyId);
      }
    };
    document.addEventListener('click', this.likeClickHandler);
  }

  bindMainReplyEvents() {
    if (this.mainReplyClickHandler) document.removeEventListener('click', this.mainReplyClickHandler);
    this.mainReplyClickHandler = e => {
      const commentDots = e.target.closest('.action-btn i.fa-comment-dots');
      if (commentDots) {
        e.preventDefault(); e.stopPropagation();
        this.toggleCommentInput();
      }
      const submitBtn = e.target.closest('#submit-reply-btn');
      if (submitBtn) {
        e.preventDefault(); e.stopPropagation();
        this.submitMainReply();
      }
    };
    document.addEventListener('click', this.mainReplyClickHandler);
  }

  toggleCommentInput() {
    const inputBar = document.querySelector('.comment-input-bar');
    if (inputBar) {
      inputBar.classList.toggle('show');
      if (inputBar.classList.contains('show')) {
        const input = inputBar.querySelector('input');
        if (input) setTimeout(() => input.focus(), 100);
      }
    }
  }

  submitNewPost() {
    // V2.0 更新: 需要知道当前板块
    if (!this.currentSection) {
      alert("请先进入一个板块再发帖！");
      return;
    }
    const title = document.getElementById('post-title').value.trim();
    const content = document.getElementById('post-content').value.trim();
    if (!title || !content) {
      alert('请填写标题和内容');
      return;
    }
    this.hidePostDialog();
    if (!window.forumManager) return;
    const postFormat = `[标题|${this.currentSection}|我|帖子|${title}|${content}]`;
    if (window.forumManager.sendPostToAPI) {
      window.forumManager.sendPostToAPI(postFormat, this.currentSection)
        .then(() => {
          setTimeout(() => this.showSection(this.currentSection), 1000);
        });
    }
  }

  sendReplyToForum(replyData) {
    // V2.0 更新: 需要传递板块名称
    if (!window.forumManager || !this.currentSection) return;
    if (window.forumManager.sendReplyToAPI) {
      const fullReply = `${replyData.prefix}\n${replyData.replyFormat}`;
      window.forumManager.sendReplyToAPI(fullReply, this.currentSection)
        .then(() => {
          setTimeout(() => this.showThreadDetail(this.currentThreadId, this.currentSection), 1000);
        });
    }
  }

  showMainList() {
    this.currentView = 'homepage';
    this.currentSection = null;
    this.currentThreadId = null;
    if (window.mobilePhone) {
      // V2.0: 回到首页
      window.mobilePhone.pushAppState({ app: 'forum', view: 'homepage', title: '论坛' });
    }
    const forumContent = document.getElementById('forum-content');
    if (forumContent) {
      forumContent.innerHTML = this.renderHomepage();
    }
  }

  async deleteThread(threadId) {
    const threadElement = document.querySelector(`.thread-item[data-thread-id="${threadId}"]`);
    const sectionName = threadElement ? threadElement.dataset.sectionName : this.currentSection;
    if (!sectionName) {
      alert('无法确定帖子所属板块！');
      return;
    }
    if (confirm(`确定要删除帖子 ID: ${threadId} 吗？`)) {
      try {
        if (!window.mobileContextEditor) throw new Error('上下文编辑器未就绪');
        const chatData = window.mobileContextEditor.getCurrentChatData();
        if (!chatData || !chatData.messages.length) throw new Error('无聊天数据');

        const firstMessage = chatData.messages[0];
        let content = firstMessage.mes || '';
        const forumRegex = /<!-- FORUM_CONTENT_START -->([\s\S]*?)<!-- FORUM_CONTENT_END -->/;
        const match = content.match(forumRegex);
        if (!match) throw new Error('未找到论坛内容');

        let forumContent = match[1];
        // 更精确的正则，包含板块名称
        const titleRegex = new RegExp(`\\[标题\\|${this.escapeRegex(sectionName)}\\|[^|]+\\|${this.escapeRegex(threadId)}\\|[^\\]]+\\]`, 'g');
        const replyRegex = new RegExp(`\\[回复\\|[^|]+\\|${this.escapeRegex(threadId)}\\|[^\\]]+\\]`, 'g');

        forumContent = forumContent.replace(titleRegex, '').replace(replyRegex, '').replace(/\n{3,}/g, '\n\n');
        const newContent = content.replace(forumRegex, `<!-- FORUM_CONTENT_START -->${forumContent.trim()}<!-- FORUM_CONTENT_END -->`);

        await window.mobileContextEditor.modifyMessage(0, newContent);

        if (window.showMobileToast) window.showMobileToast('🗑️ 帖子已删除', 'success');

        setTimeout(() => this.showSection(sectionName), 500);

      } catch (error) {
        if (window.showMobileToast) window.showMobileToast('❌ 删除失败: ' + error.message, 'error');
      }
    }
  }

  // ===========================================
  // 以下是原封不动保留的旧方法
  // ===========================================

  submitMainReply() {
    const input = document.querySelector('.comment-input-bar input');
    if (!input) return;
    const content = input.value.trim();
    if (!content) { alert('请输入回复内容'); return; }
    const forumData = this.getCurrentForumData();
    const currentThread = forumData.threads.find(t => t.id === this.currentThreadId);
    if (!currentThread) { alert('无法找到当前帖子信息'); return; }
    const threadPrefix = `我回复帖子'${currentThread.author}|${currentThread.id}|${currentThread.title}'`;
    const replyFormat = `[回复|我|${this.currentThreadId}|${content}]`;
    input.value = '';
    const inputBar = document.querySelector('.comment-input-bar');
    if (inputBar) inputBar.classList.remove('show');
    if (window.showMobileToast) window.showMobileToast('📤 回复已发送', 'success');
    this.sendReplyToForum({ type: 'reply', threadId: this.currentThreadId, content: content, prefix: threadPrefix, replyFormat: replyFormat });
  }

  bindSubReplyEvents() {
    if (this.subReplyEventsbound) return;
    this.subReplyEventsbound = true;
    this.subReplyClickHandler = e => {
      if (e.target.classList.contains('reply-to-reply')) this.showSubReplyInput(e.target.dataset.replyId);
      if (e.target.classList.contains('cancel-sub-reply-btn')) this.hideSubReplyInput(e.target.dataset.replyId);
      if (e.target.classList.contains('submit-sub-reply-btn')) this.submitSubReply(e.target.dataset.replyId, e.target.dataset.parentFloor, e.target.dataset.parentAuthor);
    };
    document.addEventListener('click', this.subReplyClickHandler);
  }

  showSubReplyInput(replyId) {
    document.querySelectorAll('.sub-reply-input-container').forEach(c => { c.style.display = 'none'; });
    const container = document.getElementById(`sub-reply-input-${replyId}`);
    if (container) {
      container.style.display = 'block';
      const textarea = container.querySelector('.sub-reply-input');
      if (textarea) textarea.focus();
    }
  }

  hideSubReplyInput(replyId) {
    const container = document.getElementById(`sub-reply-input-${replyId}`);
    if (container) {
      container.style.display = 'none';
      const textarea = container.querySelector('.sub-reply-input');
      if (textarea) textarea.value = '';
    }
  }

  submitSubReply(replyId, parentFloor, parentAuthor) {
    const container = document.getElementById(`sub-reply-input-${replyId}`);
    if (!container) return;
    const textarea = container.querySelector('.sub-reply-input');
    if (!textarea) return;
    const content = textarea.value.trim();
    if (!content) { alert('请输入回复内容'); return; }
    const forumData = this.getCurrentForumData();
    const currentReplies = forumData.replies[this.currentThreadId] || [];
    let parentReply = currentReplies.find(r => r.id === replyId || r.author === parentAuthor);
    if (!parentReply) { alert('无法找到被回复的评论信息'); return; }
    const commentPrefix = `我回复评论'${parentReply.author}|${this.currentThreadId}|${parentReply.content}'`;
    const replyFormat = `[回复|我|${this.currentThreadId}|回复${parentReply.author}：${content}]`;
    this.sendReplyToForum({ type: 'subreply', threadId: this.currentThreadId, parentFloor, parentAuthor, content, prefix: commentPrefix, replyFormat });
    this.hideSubReplyInput(replyId);
  }

  showPostDialog() {
    const dialog = document.getElementById('post-dialog');
    if (dialog) {
      dialog.style.display = 'flex';
      document.getElementById('post-title').value = '';
      document.getElementById('post-content').value = '';
    }
  }

  hidePostDialog() {
    const dialog = document.getElementById('post-dialog');
    if (dialog) dialog.style.display = 'none';
  }

  refreshForum() {
    console.log('[Forum UI] 刷新论坛内容');
    this.refreshThreadList();
  }

  refreshThreadList() {
    const content = document.getElementById('forum-content');
    if (content) {
      if (this.currentView === 'section' && this.currentSection) {
        content.innerHTML = this.renderSection(this.currentSection);
      } else {
        content.innerHTML = this.renderHomepage();
      }
    }
  }

  generateDemoContent() {
    if (window.forumManager) {
      window.forumManager.generateForumContent().then(() => {
        setTimeout(() => this.refreshThreadList(), 1000);
      });
    }
  }

  showForumControl() {
    if (window.mobilePhone) {
      window.mobilePhone.pushAppState({ app: 'forum', title: '论坛设置', view: 'forumControl' });
    } else if (window.forumManager) {
      window.forumManager.showForumPanel();
    }
  }

  resetState() {
    this.currentView = 'homepage';
    this.currentSection = null;
    this.currentThreadId = null;
    if (this.clickHandler) document.removeEventListener('click', this.clickHandler);
    if (this.likeClickHandler) document.removeEventListener('click', this.likeClickHandler);
    if (this.mainReplyClickHandler) document.removeEventListener('click', this.mainReplyClickHandler);
    this.showMainList();
  }

  initThreadLikeData(threadId) {
    if (!this.likesData[threadId]) this.likesData[threadId] = { likes: Math.floor(Math.random() * 50) + 10, isLiked: false };
  }

  initReplyLikeData(replyId) {
    if (!this.replyLikesData[replyId]) this.replyLikesData[replyId] = { likes: Math.floor(Math.random() * 10) + 1, isLiked: false };
  }

  getLikeCount(threadId) {
    this.initThreadLikeData(threadId);
    return this.likesData[threadId].likes;
  }

  getLikeIconClass(threadId) {
    this.initThreadLikeData(threadId);
    return this.likesData[threadId].isLiked ? 'fas' : 'far';
  }

  getReplyLikeCount(replyId) {
    this.initReplyLikeData(replyId);
    return this.replyLikesData[replyId].likes;
  }

  getReplyLikeIconClass(replyId) {
    this.initReplyLikeData(replyId);
    return this.replyLikesData[replyId].isLiked ? 'fas' : 'far';
  }

  toggleThreadLike(threadId) {
    this.initThreadLikeData(threadId);
    const likeData = this.likesData[threadId];
    likeData.isLiked ? likeData.likes-- : likeData.likes++;
    likeData.isLiked = !likeData.isLiked;
    this.updateAllThreadLikeButtons(threadId);
    return likeData;
  }

  toggleReplyLike(replyId) {
    this.initReplyLikeData(replyId);
    const likeData = this.replyLikesData[replyId];
    likeData.isLiked ? likeData.likes-- : likeData.likes++;
    likeData.isLiked = !likeData.isLiked;
    this.updateAllReplyLikeButtons(replyId);
    return likeData;
  }

  updateAllThreadLikeButtons(threadId) {
    const buttons = document.querySelectorAll(`.like-btn[data-thread-id="${threadId}"]`);
    const likeData = this.likesData[threadId];
    buttons.forEach(button => {
      const icon = button.querySelector('i');
      const textNode = button.childNodes[button.childNodes.length - 1];
      if (icon) {
        icon.className = likeData.isLiked ? 'fas fa-heart' : 'far fa-heart';
        icon.style.color = likeData.isLiked ? '#e74c3c' : '';
      }
      if (textNode && textNode.nodeType === Node.TEXT_NODE) textNode.textContent = ` ${likeData.likes}`;
      if (likeData.isLiked) {
        button.classList.add('liked');
        this.addLikeAnimation(button);
      } else {
        button.classList.remove('liked');
      }
    });
  }

  updateAllReplyLikeButtons(replyId) {
    const buttons = document.querySelectorAll(`.like-reply[data-reply-id="${replyId}"]`);
    const likeData = this.replyLikesData[replyId];
    buttons.forEach(button => {
      const icon = button.querySelector('i');
      const textNode = button.childNodes[button.childNodes.length - 1];
      if (icon) {
        icon.className = likeData.isLiked ? 'fas fa-heart' : 'far fa-heart';
        icon.style.color = likeData.isLiked ? '#e74c3c' : '';
      }
      if (textNode && textNode.nodeType === Node.TEXT_NODE) textNode.textContent = ` ${likeData.likes}`;
      if (likeData.isLiked) {
        button.classList.add('liked');
        this.addLikeAnimation(button);
      } else {
        button.classList.remove('liked');
      }
    });
  }

  addLikeAnimation(button) {
    button.style.transform = 'scale(1.2)';
    button.style.transition = 'transform 0.2s ease';
    setTimeout(() => { button.style.transform = 'scale(1)'; }, 200);
    const heart = document.createElement('div');
    heart.innerHTML = '❤️';
    heart.style.cssText = `position: absolute; pointer-events: none; font-size: 16px; z-index: 1000; animation: heartFloat 1s ease-out forwards;`;
    const rect = button.getBoundingClientRect();
    const phoneContainer = document.querySelector('.mobile-phone-container');
    const phoneRect = phoneContainer ? phoneContainer.getBoundingClientRect() : { left: 0, top: 0 };
    heart.style.left = rect.left - phoneRect.left + rect.width / 2 + 'px';
    heart.style.top = rect.top - phoneRect.top + 'px';
    if (phoneContainer) phoneContainer.appendChild(heart);
    else document.body.appendChild(heart);
    setTimeout(() => { if (heart.parentNode) heart.parentNode.removeChild(heart); }, 1000);
  }





  /**
    * V2.1 新增: 显示转发联系人列表
    * @param {string} threadId - 帖子ID
    * @param {string|null} replyId - 回复ID (可选)
    */
  showForwardContactList(threadId, replyId = null) {
    console.log(`[步骤1] 进入 showForwardContactList 函数，threadId: ${threadId}, replyId: ${replyId}`);
    if (!window.friendRenderer) {
      this.showToast('好友列表模块未加载', 'error');
      return;
    }

    // 1. 获取要转发的内容
    console.log("[步骤2] 准备获取帖子内容...");
    const forumData = this.parseForumData();
    const thread = forumData.allThreads.find(t => t.id === threadId);
    if (!thread) {
      this.showToast('找不到要转发的帖子', 'error');
      return;
    }

    let contentToForward;
    if (replyId) {
      const reply = (forumData.allReplies[threadId] || []).find(r => r.id === replyId);
      if (!reply) {
        this.showToast('找不到要转发的回复', 'error');
        return;
      }
      contentToForward = `转发了【${thread.title}】下的回复：\n${reply.author}: ${reply.content}`;
    } else {
      contentToForward = `转发的帖子：\n【${thread.title}】\n${thread.content}`;
    }

    // 2. 获取联系人列表
    console.log("[步骤4] 准备获取联系人列表...");
    const contacts = window.friendRenderer.extractFriendsFromContext();
    if (contacts.length === 0) {
      this.showToast('没有联系人可以转发', 'warning');
      return;
    }

    // 3. 创建并显示弹窗
    const contactsHTML = contacts.map(contact => `
            <div class="contact-item" data-contact-id="${contact.number}" data-contact-name="${this.escapeHtml(contact.name)}" data-is-group="${contact.isGroup}">
                <div class="contact-avatar">${this.generateAvatarHTML(contact.name)}</div>
                <div class="contact-info">
                    <div class="contact-name">${this.escapeHtml(contact.name)}</div>
                    <div class="contact-id">ID: ${contact.number} ${contact.isGroup ? '(群聊)' : ''}</div>
                </div>
                <button class="send-forward-btn">发送</button>
            </div>
        `).join('');

    const modalHTML = `
            <div class="forum-dialog" id="forward-dialog">
                <div class="dialog-overlay"></div>
                <div class="dialog-content">
                    <div class="dialog-header">
                        <h3>转发给...</h3>
                        <button class="close-btn">×</button>
                    </div>
                    <div class="dialog-body" style="padding: 0 16px 16px;">
                        <div class="contact-list">${contactsHTML}</div>
                    </div>
                </div>
            </div>
        `;
    console.log("[步骤6] 弹窗HTML已生成。准备插入到页面...");
    // 移除旧弹窗
    const oldDialog = document.getElementById('forward-dialog');
    if (oldDialog) oldDialog.remove();

    document.body.insertAdjacentHTML('beforeend', modalHTML);
    console.log("[步骤7] 弹窗已插入页面。");
    // 4. 绑定弹窗内部事件
    const dialog = document.getElementById('forward-dialog');
    const close = () => dialog.remove();
    dialog.querySelector('.dialog-overlay').addEventListener('click', close);
    dialog.querySelector('.close-btn').addEventListener('click', close);

    dialog.querySelectorAll('.contact-item').forEach(item => {
      item.querySelector('.send-forward-btn').addEventListener('click', () => {
        const contactId = item.dataset.contactId;
        const contactName = item.dataset.contactName;
        const isGroup = item.dataset.isGroup === 'true';

        this.performForward(contactId, contactName, isGroup, contentToForward);
        close();
      });
    });
    console.log("[步骤8] 弹窗事件绑定完成。函数执行完毕！");
  }

  /**
   * V2.1 新增: 执行转发操作
   */
  async performForward(contactId, contactName, isGroup, content) {
    console.log(`[Forum UI] 执行转发给 ${contactName}(${contactId})`, content);

    if (!window.messageSender || !window.messageApp) {
      this.showToast('消息发送模块未就绪', 'error');
      return;
    }

    try {
      // 1. 设置发送目标
      window.messageSender.setCurrentChat(contactId, contactName, isGroup);

      // 2. 构建并发送消息
      const success = await window.messageSender.sendForwardedContent(contactId, contactName, isGroup, content);

      if (success) {
        this.showToast(`已成功转发给 ${contactName}`, 'success');

        // 3. 延迟后跳转到聊天界面
        setTimeout(() => {
          window.messageApp.showMessageDetail(contactId, contactName);
        }, 500);
      } else {
        throw new Error('消息发送失败');
      }
    } catch (error) {
      console.error('[Forum UI] 转发失败:', error);
      this.showToast(`转发失败: ${error.message}`, 'error');
    }
  }

  /**
    * 显示提示消息
    */
  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `live-toast ${type}`;
    toast.textContent = message;

    document.body.appendChild(toast);

    setTimeout(() => {
      toast.classList.add('show');
    }, 100);

    setTimeout(() => {
      toast.classList.remove('show');
      setTimeout(() => {
        toast.remove();
      }, 300);
    }, 3000);
  }

}

// 创建全局实例
window.ForumUI = ForumUI;
window.forumUI = new ForumUI();

// 获取论坛应用内容的全局函数
window.getForumAppContent = function () {
  return window.forumUI.getForumMainHTML();
};

// 绑定论坛应用事件的全局函数
window.bindForumEvents = function () {
  if (window.forumUI) {
    window.forumUI.bindEvents();
    console.log('[Forum UI] 事件绑定完成');
  }
};

console.log('[Forum UI v2.0] 论坛UI模块加载完成');