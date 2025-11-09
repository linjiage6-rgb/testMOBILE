// ==SillyTavern Forum Manager==
// @name         Forum Manager for Mobile Extension
// @version      2.0.0
// @description  论坛自动更新管理器，支持分板块的论坛结构
// @author       Assistant & cd

/**
 * 论坛管理器类 v2.0 羽三妄修改
 * - 引入两阶段生成逻辑：生成论坛结构 -> 生成板块帖子
 * - 适配新的数据格式和AI提示词
 * - 管理论坛结构和帖子内容的存储与更新
 */
class ForumManager {
  constructor() {
    this.isInitialized = false;
    this.currentSettings = {
      enabled: true,
      selectedStyle: '贴吧老哥',
      autoUpdate: true,
      threshold: 10,
      apiConfig: {
        url: '',
        apiKey: '',
        model: '',
      },
    };
    this.isProcessing = false;
    this.lastProcessedCount = 0;

    // V2.0 新增: 论坛结构缓存
    this.forumStructure = null;

    // 新增：生成状态监控相关
    this.isMonitoringGeneration = false;
    this.pendingInsertions = []; // 待插入的消息队列
    this.generationCheckInterval = null;
    this.statusUpdateTimer = null; // 状态更新定时器
    this.maxWaitTime = 300000; // 最大等待时间: 5分钟

    // 绑定方法
    this.initialize = this.initialize.bind(this);
    this.generateForumContent = this.generateForumContent.bind(this);
    this.updateContextWithForum = this.updateContextWithForum.bind(this);
    this.checkGenerationStatus = this.checkGenerationStatus.bind(this);
    this.waitForGenerationComplete = this.waitForGenerationComplete.bind(this);
    this.processInsertionQueue = this.processInsertionQueue.bind(this);
  }

  /**
   * 初始化论坛管理器
   */
  async initialize() {
    try {
      console.log('[Forum Manager] 初始化开始 (v2.0)...');

      // 加载设置
      this.loadSettings();

      // 等待其他模块初始化完成
      await this.waitForDependencies();

      // 创建UI
      this.createForumUI();

      // 注册控制台命令
      this.registerConsoleCommands();

      this.isInitialized = true;
      console.log('[Forum Manager] ✅ 初始化完成 (v2.0)');

      // 浏览器兼容性检测和提示
      this.detectBrowserAndShowTips();
    } catch (error) {
      console.error('[Forum Manager] 初始化失败:', error);
    }
  }

  /**
   * 检测浏览器并显示兼容性提示
   */
  detectBrowserAndShowTips() {
    const userAgent = navigator.userAgent;
    const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
    const isVia = /Via/.test(userAgent);

    if (isSafari || isVia) {
      console.log('%c🍎 Safari/Via兼容性提示', 'color: #ff6b6b; font-weight: bold; font-size: 14px;');
      console.log(
        '%c如果遇到按钮无响应问题，请运行: MobileContext.fixBrowserCompatibility()',
        'color: #4ecdc4; font-size: 12px;',
      );
      console.log('%c更多诊断信息: MobileContext.quickDiagnosis()', 'color: #45b7d1; font-size: 12px;');
    }
  }

  /**
   * 等待依赖模块加载完成
   */
  async waitForDependencies() {
    return new Promise(resolve => {
      const checkDeps = () => {
        const contextEditorReady = window.mobileContextEditor !== undefined;
        const customAPIReady = window.mobileCustomAPIConfig !== undefined;

        if (contextEditorReady && customAPIReady) {
          console.log('[Forum Manager] 依赖模块已就绪');
          resolve();
        } else {
          console.log('[Forum Manager] 等待依赖模块...', {
            contextEditor: contextEditorReady,
            customAPI: customAPIReady,
          });
          setTimeout(checkDeps, 500);
        }
      };
      checkDeps();
    });
  }

  /**
   * 创建论坛UI按钮 - 已移除浮动按钮，现在通过手机框架集成
   */
  createForumUI() {
    console.log('[Forum Manager] ✅ 论坛UI已集成到手机框架中');
  }


  /**
   * V2.1 修改/修复: 强制重新生成论坛结构（破坏性操作）
   * - 新增了对当前选定风格的传递
   */
  async regenerateStructure() {
    console.log('[Forum Manager v2.1] 🚀 执行强制重建论坛结构...');
    if (this.isProcessing) {
      this.showToast('正在处理其他任务，请稍候', 'warning');
      return false;
    }

    this.isProcessing = true;
    this.updateStatus('正在清除旧结构...', 'info');

    try {
      // 1. 清除所有现有内容（包括结构和帖子）
      await this.clearForumContent(true);

      this.updateStatus('正在生成新结构...', 'info');

      // 2. 获取聊天数据
      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages) throw new Error('无法获取聊天数据');

      // 3. 【核心修复】调用API生成新结构，并传入当前选择的风格
      const currentStyle = this.currentSettings.selectedStyle;
      console.log(`[Forum Manager] 使用当前风格【${currentStyle}】来生成论坛结构。`);
      const structureContent = await this.callForumStructureAPI(chatData, currentStyle);
      if (!structureContent) throw new Error('AI未能生成有效的论坛结构');

      // 4. 将新结构写入上下文
      await this.updateContextWithForumStructure(structureContent);

      // 5. 刷新内部缓存和UI
      this.forumStructure = await this.getForumStructure();
      this.clearForumUICache();

      this.showToast('✅ 论坛结构已成功重建！', 'success');
      this.updateStatus('结构重建成功', 'success');
      return true;

    } catch (error) {
      console.error('[Forum Manager] 重建结构失败:', error);
      this.showToast(`❌ 重建失败: ${error.message}`, 'error');
      this.updateStatus(`重建失败: ${error.message}`, 'error');
      return false;
    } finally {
      this.isProcessing = false;
    }
  }



  /**
   * V2.1 新增: 为指定板块生成帖子内容
   * @param {string} sectionName - 目标板块名称
   * @param {boolean} force - 是否强制生成
   */
  async generatePostsForSection(sectionName, force = false) {
    console.log(`[Forum Manager v2.1] 🚀 为板块【${sectionName}】生成帖子...`);
    if (this.isProcessing) {
      this.showToast('正在处理其他任务，请稍候', 'warning');
      return false;
    }

    this.isProcessing = true;
    this.updateStatus(`生成【${sectionName}】内容...`, 'info');

    try {
      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages) throw new Error('无法获取聊天数据');

      const contentToGenerate = await this.callPostsForSectionAPI(chatData, sectionName);
      if (!contentToGenerate) throw new Error('AI未能生成有效的帖子内容');

      await this.updateContextWithForumPosts(contentToGenerate);
      this.clearForumUICache();

      this.showToast(`✅ 板块【${sectionName}】内容已更新！`, 'success');
      this.updateStatus(`板块【${sectionName}】更新成功`, 'success');
      return true;
    } catch (error) {
      console.error(`[Forum Manager] 为板块【${sectionName}】生成帖子失败:`, error);
      this.showToast(`❌ 生成失败: ${error.message}`, 'error');
      this.updateStatus(`生成失败: ${error.message}`, 'error');
      return false;
    } finally {
      this.isProcessing = false;
    }
  }





  /**
   * 显示论坛控制面板
   */
  showForumPanel() {
    // 如果面板已存在，直接显示
    if (document.getElementById('forum-panel-overlay')) {
      document.getElementById('forum-panel-overlay').style.display = 'flex';
      return;
    }

    const overlay = document.createElement('div');
    overlay.id = 'forum-panel-overlay';
    overlay.style.cssText = `
            position: absolute;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            background-color: rgba(0, 0, 0, 0.7);
            z-index: 9999;
            display: flex;
            align-items: center;
            justify-content: center;
        `;

    const panel = document.createElement('div');
    panel.id = 'forum-control-panel';
    panel.style.cssText = `
            background: #fff;
            border-radius: 15px;
            padding: 30px;
            width: 90%;
            max-width: 500px;
            max-height: 80%;
            overflow-y: auto;
            box-shadow: 0 10px 30px rgba(0,0,0,0.5);
            color: white;
        `;

    panel.innerHTML = `
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px;">
                <h2 style="margin: 0; color: #667eea;">📰 论坛管理器</h2>
                <button id="close-forum-panel" style="background: none; border: none; color: #ccc; font-size: 24px; cursor: pointer;">×</button>
            </div>

            <div style="margin-bottom: 20px;">
                <label style="display: block; margin-bottom: 10px; color: #333;">选择论坛风格:</label>
                <select id="forum-style-select" style="width: 100%; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #eee; color: #333;">
                    <!-- 风格选项将通过JavaScript动态加载 -->
                </select>
            </div>

            <div style="margin-bottom: 20px;">
                <label style="display: block; margin-bottom: 10px; color: #333;">自定义前缀 (发送给模型的额外提示词):</label>
                <textarea id="forum-custom-prefix" placeholder="在此输入自定义前缀，将添加到风格提示词前面..."
                          style="width: 100%; height: 80px; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #eee; color: #333; resize: vertical; font-family: monospace; font-size: 16px;"></textarea>
                <div style="margin-top: 5px; font-size: 16px; color: #333;">
                    提示: 可以用来添加特殊指令、角色设定或生成要求
                </div>
            </div>

            <div style="margin-bottom: 20px;">
                <label style="display: block; margin-bottom: 10px; color: #333;">消息阈值 (触发论坛生成):</label>
                <input type="number" id="forum-threshold" value="${this.currentSettings.threshold}" min="1" max="100"
                       style="width: 100%; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #eee; color: #333;">
            </div>

            <div style="margin-bottom: 20px;">
                <label style="display: flex; align-items: center; color: #333; cursor: pointer;">
                    <input type="checkbox" id="forum-auto-update" ${this.currentSettings.autoUpdate ? 'checked' : ''}
                           style="margin-right: 10px;background: #fff;color: #333;">
                    自动生成论坛内容
                </label>
            </div>

            <div style="display: flex; gap: 10px; flex-wrap: wrap;">
                <button id="generate-forum-now" style="flex: 1; padding: 12px; background: #667eea; color: #fff; border: none; border-radius: 5px; cursor: pointer; min-width: 120px;">
                    立即生成/更新
                </button>
                <button id="clear-forum-content" style="flex: 1; padding: 12px; background: #e74c3c; color: #fff; border: none; border-radius: 5px; cursor: pointer; min-width: 120px;">
                    清除论坛内容
                </button>
                <button id="forum-settings" style="flex: 1; padding: 12px; background: #95a5a6; color: #fff; border: none; border-radius: 5px; cursor: pointer; min-width: 120px;">
                    API设置
                </button>
            </div>

            <div id="forum-status" style="margin-top: 20px; padding: 10px; background: #2c3e50; border-radius: 5px; font-size: 12px; color: #fff;">
                状态: 就绪
            </div>

            <div id="forum-queue-status" style="margin-top: 10px; padding: 8px; background: #34495e; border-radius: 5px; font-size: 11px; color: #ecf0f1;">
                <div style="font-weight: bold; margin-bottom: 5px;">🔄 生成状态监控</div>
                <div>SillyTavern生成状态: <span id="generation-status">检查中...</span></div>
                <div>待插入队列: <span id="queue-count">0</span> 项</div>
                <div style="margin-top: 5px;">
                    <button id="clear-queue-btn" style="background: #e67e22; color: #fff; border: none; padding: 3px 8px; border-radius: 3px; font-size: 10px; cursor: pointer;">清空队列</button>
                    <button id="refresh-status-btn" style="background: #3498db; color: #fff; border: none; padding: 3px 8px; border-radius: 3px; font-size: 10px; cursor: pointer; margin-left: 5px;">刷新状态</button>
                </div>
            </div>
        `;

    overlay.appendChild(panel);
    document.body.appendChild(overlay);

    // 初始化风格选择器
    this.initializePanelStyleSelector();

    // 设置前缀值
    if (window.forumStyles) {
      document.getElementById('forum-custom-prefix').value = window.forumStyles.getCustomPrefix();
    }

    // 绑定事件
    this.bindPanelEvents();
  }

  /**
   * 初始化面板风格选择器
   */
  initializePanelStyleSelector() {
    const styleSelect = document.getElementById('forum-style-select');
    if (!styleSelect) return;

    try {
      // 清空现有选项
      styleSelect.innerHTML = '';

      // 添加预设风格
      if (window.forumStyles && window.forumStyles.styles) {
        const presetStyles = Object.keys(window.forumStyles.styles);
        if (presetStyles.length > 0) {
          const presetGroup = document.createElement('optgroup');
          presetGroup.label = '预设风格';

          presetStyles.forEach(styleName => {
            const option = document.createElement('option');
            option.value = styleName;
            option.textContent = styleName;
            presetGroup.appendChild(option);
          });

          styleSelect.appendChild(presetGroup);
        }
      }

      // 添加自定义风格
      if (window.forumStyles && window.forumStyles.getAllCustomStyles) {
        const customStyles = window.forumStyles.getAllCustomStyles();
        if (customStyles.length > 0) {
          const customGroup = document.createElement('optgroup');
          customGroup.label = '自定义风格';

          customStyles.forEach(style => {
            const option = document.createElement('option');
            option.value = style.name;
            option.textContent = `${style.name} (自定义)`;
            customGroup.appendChild(option);
          });

          styleSelect.appendChild(customGroup);
        }
      }

      // 设置当前选中的风格
      if (this.currentSettings.selectedStyle) {
        styleSelect.value = this.currentSettings.selectedStyle;
      }

      // 如果没有找到当前风格，默认选择第一个
      if (!styleSelect.value && styleSelect.options.length > 0) {
        styleSelect.selectedIndex = 0;
        this.currentSettings.selectedStyle = styleSelect.value;
        this.saveSettings();
      }

      console.log('[ForumManager] 面板风格选择器已初始化，共', styleSelect.options.length, '个选项');
    } catch (error) {
      console.error('[ForumManager] 初始化面板风格选择器失败:', error);

      // 降级处理：添加默认风格
      styleSelect.innerHTML = '<option value="贴吧老哥">贴吧老哥</option>';
      styleSelect.value = '贴吧老哥';
      this.currentSettings.selectedStyle = '贴吧老哥';
    }
  }

  /**
   * 绑定面板事件
   */
  bindPanelEvents() {
    const overlay = document.getElementById('forum-panel-overlay');

    // 关闭面板
    document.getElementById('close-forum-panel').addEventListener('click', () => {
      overlay.style.display = 'none';
      this.stopStatusUpdateTimer();
    });

    // 点击遮罩层关闭
    overlay.addEventListener('click', e => {
      if (e.target === overlay) {
        overlay.style.display = 'none';
        this.stopStatusUpdateTimer();
      }
    });

    // 风格选择
    document.getElementById('forum-style-select').addEventListener('change', e => {
      this.currentSettings.selectedStyle = e.target.value;
      this.saveSettings();
    });

    // 自定义前缀设置
    document.getElementById('forum-custom-prefix').addEventListener('input', e => {
      if (window.forumStyles) {
        window.forumStyles.setCustomPrefix(e.target.value);
      }
    });

    // 前缀输入框失焦时保存
    document.getElementById('forum-custom-prefix').addEventListener('blur', e => {
      if (window.forumStyles) {
        window.forumStyles.setCustomPrefix(e.target.value);
        console.log('[Forum Manager] 前缀已更新');
      }
    });

    // 阈值设置
    document.getElementById('forum-threshold').addEventListener('change', e => {
      this.currentSettings.threshold = parseInt(e.target.value);
      this.saveSettings();
    });

    // 自动更新开关
    document.getElementById('forum-auto-update').addEventListener('change', e => {
      this.currentSettings.autoUpdate = e.target.checked;
      this.saveSettings();
    });

    // 立即生成论坛
    document.getElementById('generate-forum-now').addEventListener('click', () => {
      console.log('[Forum Manager] 🔘 立即生成按钮被点击（来自forum-manager.js）');
      this.generateForumContent(true); // 强制生成，不检查消息增量
    });

    // 清除论坛内容
    document.getElementById('clear-forum-content').addEventListener('click', () => {
      this.clearForumContent();
    });

    // API设置
    document.getElementById('forum-settings').addEventListener('click', () => {
      if (window.mobileCustomAPIConfig) {
        window.mobileCustomAPIConfig.showConfigPanel();
      } else {
        this.updateStatus('API配置模块未就绪', 'error');
      }
    });

    // 新增：队列管理按钮
    document.getElementById('clear-queue-btn').addEventListener('click', () => {
      this.clearQueue();
      this.updateQueueStatusDisplay();
    });

    document.getElementById('refresh-status-btn').addEventListener('click', () => {
      this.updateQueueStatusDisplay();
    });

    // 启动状态更新定时器
    this.startStatusUpdateTimer();
  }

  /**
   * V2.0 重构: 生成论坛内容
   * @param {boolean} force - 是否强制生成，无视阈值
   * @param {string|null} sectionName - 如果指定，则只为该板块生成帖子
   */
  async generateForumContent(force = false, sectionName = null) {
    const caller = force ? '手动强制生成' : '自动检查生成';
    console.log(`[Forum Manager v2.0] 📞 调用源: ${caller}, 板块: ${sectionName || '未指定'}`);

    if (this.isProcessing) {
      console.log('[Forum Manager] 正在处理中，跳过重复请求');
      this.updateStatus('正在处理中，请稍候...', 'warning');
      return false;
    }

    try {
      this.isProcessing = true;
      this.updateStatus('准备生成...', 'info');

      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) {
        console.log('[Forum Manager] 无聊天数据，跳过生成');
        return false;
      }

      // 检查论坛结构是否存在
      this.forumStructure = await this.getForumStructure();

      let contentToGenerate;

      if (!this.forumStructure) {
        // 1. 如果论坛结构不存在，则生成结构
        console.log('[Forum Manager] 论坛结构不存在，开始生成论坛结构...');
        this.updateStatus('生成论坛结构...', 'info');
        contentToGenerate = await this.callForumStructureAPI(chatData);
        if (contentToGenerate) {
          await this.updateContextWithForumStructure(contentToGenerate);
          // 成功生成结构后，刷新缓存
          this.forumStructure = await this.getForumStructure();
          this.updateStatus('论坛结构已生成！', 'success');
        }
      } else if (sectionName) {
        // 2. 如果指定了板块，为该板块生成帖子
        console.log(`[Forum Manager] 为板块【${sectionName}】生成帖子...`);
        this.updateStatus(`生成【${sectionName}】板块内容...`, 'info');
        contentToGenerate = await this.callPostsForSectionAPI(chatData, sectionName);
        if (contentToGenerate) {
          await this.updateContextWithForumPosts(contentToGenerate);
          this.updateStatus(`【${sectionName}】板块内容已更新！`, 'success');
        }
      } else {
        // 3. 如果结构存在但未指定板块 (例如，用户点击了“立即生成”)
        // 默认刷新第一个板块
        const firstSection = this.forumStructure.sections[0]?.name;
        if (firstSection) {
          console.log(`[Forum Manager] 未指定板块，默认刷新第一个板块【${firstSection}】...`);
          this.updateStatus(`刷新【${firstSection}】板块...`, 'info');
          contentToGenerate = await this.callPostsForSectionAPI(chatData, firstSection);
          if (contentToGenerate) {
            await this.updateContextWithForumPosts(contentToGenerate);
            this.updateStatus(`【${firstSection}】板块已刷新！`, 'success');
          }
        } else {
          // 如果连板块都没有，重新生成结构
          console.log('[Forum Manager] 结构存在但无板块，重新生成结构...');
          this.updateStatus('重新生成论坛结构...', 'info');
          contentToGenerate = await this.callForumStructureAPI(chatData);
          if (contentToGenerate) {
            await this.updateContextWithForumStructure(contentToGenerate);
            this.forumStructure = await this.getForumStructure();
            this.updateStatus('论坛结构已更新！', 'success');
          }
        }
      }

      if (contentToGenerate) {
        this.lastProcessedCount = chatData.messages.length;
        if (window.forumAutoListener) {
          window.forumAutoListener.lastProcessedMessageCount = this.lastProcessedCount;
        }
        this.clearForumUICache();
        console.log('[Forum Manager] ✅ 生成流程成功完成');
        return true;
      } else {
        // 如果没有生成新内容（例如AI返回空），也应该算作处理完成
        throw new Error("AI未能生成有效内容。");
      }

    } catch (error) {
      console.error('[Forum Manager] 生成论坛内容失败:', error);
      this.updateStatus(`生成失败: ${error.message}`, 'error');
      if (window.showMobileToast) {
        window.showMobileToast(`❌ 论坛生成失败: ${error.message}`, 'error');
      }
      return false;
    } finally {
      this.isProcessing = false;
      // 确保auto-listener的状态也被重置
      if (window.forumAutoListener) {
        window.forumAutoListener.isProcessingRequest = false;
      }
    }
  }

  /**
   * V2.0 新增: 从上下文中获取论坛结构
   */
  async getForumStructure() {
    try {
      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) {
        return null;
      }

      const firstMessageContent = chatData.messages[0].mes || '';

      const structureRegex = /<!-- FORUM_STRUCTURE_START -->([\s\S]*?)<!-- FORUM_STRUCTURE_END -->/;
      const match = firstMessageContent.match(structureRegex);

      if (match && match[1]) {
        return this.parseForumStructure(match[1]);
      }
      return null;
    } catch (error) {
      console.error('[Forum Manager] 获取论坛结构失败:', error);
      return null;
    }
  }

  /**
   * V2.0 新增: 解析论坛结构文本
   */
  parseForumStructure(structureText) {
    const structure = { name: '', description: '', sections: [] };
    const infoRegex = /\[论坛信息\|名称=([^|]+)\|简介=([^\]]+)\]/;
    const sectionsRegex = /\[板块列表\|([^\]]+)\]/;

    const infoMatch = structureText.match(infoRegex);
    if (infoMatch) {
      structure.name = infoMatch[1].trim();
      structure.description = infoMatch[2].trim();
    }

    const sectionsMatch = structureText.match(sectionsRegex);
    if (sectionsMatch && sectionsMatch[1]) {
      structure.sections = sectionsMatch[1].split(',').map(s => {
        const parts = s.split(':');
        return {
          name: parts[0]?.trim() || '未命名板块',
          description: parts[1]?.trim() || '暂无简介'
        };
      }).filter(s => s.name);
    }

    if (structure.name && structure.sections.length > 0) {
      return structure;
    }
    return null;
  }

  /**
   * V2.1 修改/修复: 调用API生成论坛结构
   * - 新增 styleName 参数
   */
  async callForumStructureAPI(chatData, styleName) {
    try {
      console.log(`🚀 [论坛API] ===== 开始生成【${styleName}】风格的论坛结构 =====`);
      if (!window.mobileCustomAPIConfig || !window.mobileCustomAPIConfig.isAPIAvailable()) {
        throw new Error('请先配置API');
      }
      const contextInfo = this.buildContextInfo(chatData);

      // 【核心修复】在调用 getStylePrompt 时传入 styleName 和正确的 operationType
      const stylePrompt = window.forumStyles.getStylePrompt(styleName, 'generateStructure');

      const messages = [{ role: 'system', content: stylePrompt }, { role: 'user', content: `请根据以下聊天记录生成论坛结构：\n\n${contextInfo}` }];
      const response = await window.mobileCustomAPIConfig.callAPI(messages, { temperature: 0.7, max_tokens: 500 });

      if (response && response.content) {
        console.log('✅ [论坛API] 生成的论坛结构:');
        console.log(response.content);
        return response.content;
      } else {
        throw new Error('API返回空内容');
      }
    } catch (error) {
      console.error('❌ [论坛API] 生成论坛结构失败:', error);
      throw error;
    }
  }

  /**
   * V2.0 新增: 调用API为指定板块生成帖子
   */
  async callPostsForSectionAPI(chatData, sectionName) {
    try {
      console.log(`🚀 [论坛API] ===== 开始为【${sectionName}】板块生成帖子 =====`);
      if (!window.mobileCustomAPIConfig || !window.mobileCustomAPIConfig.isAPIAvailable()) {
        throw new Error('请先配置API');
      }
      const contextInfo = this.buildContextInfo(chatData);
      const stylePrompt = window.forumStyles.getStylePrompt(this.currentSettings.selectedStyle, 'generatePosts', sectionName);
      const messages = [{ role: 'system', content: stylePrompt }, { role: 'user', content: `请根据以下聊天记录生成帖子：\n\n${contextInfo}` }];
      const response = await window.mobileCustomAPIConfig.callAPI(messages, { temperature: 0.8, max_tokens: 2000 });
      if (response && response.content) {
        console.log(`✅ [论坛API] 为【${sectionName}】生成的帖子内容:`);
        console.log(response.content);
        return response.content;
      } else {
        throw new Error('API返回空内容');
      }
    } catch (error) {
      console.error(`❌ [论坛API] 为【${sectionName}】生成帖子失败:`, error);
      throw error;
    }
  }

  /**
   * V2.0 新增: 更新上下文中的论坛结构
   */
  async updateContextWithForumStructure(structureContent) {
    try {
      console.log('[Forum Manager] 开始在第1楼层写入论坛结构...');
      if (!window.mobileContextEditor) throw new Error('上下文编辑器未就绪');

      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages) throw new Error('无聊天数据');

      const structureSection = `<!-- FORUM_STRUCTURE_START -->\n${structureContent.trim()}\n<!-- FORUM_STRUCTURE_END -->`;

      let newContent = structureSection;
      let messageIndex = 0;

      if (chatData.messages.length > 0) {
        const firstMessage = chatData.messages[0];
        const originalContent = firstMessage.mes || '';
        // 替换或添加结构，保留原有的帖子内容
        const structureRegex = /<!-- FORUM_STRUCTURE_START -->[\s\S]*?<!-- FORUM_STRUCTURE_END -->\n*/;
        if (structureRegex.test(originalContent)) {
          newContent = originalContent.replace(structureRegex, structureSection + '\n\n');
        } else {
          newContent = structureSection + '\n\n' + originalContent;
        }
        await window.mobileContextEditor.modifyMessage(0, newContent.trim());
      } else {
        messageIndex = await window.mobileContextEditor.addMessage(newContent.trim(), false, '论坛系统');
      }

      console.log('[Forum Manager] ✅ 论坛结构已写入上下文');
      return true;
    } catch (error) {
      console.error('[Forum Manager] 写入论坛结构失败:', error);
      return false;
    }
  }

  /**
   * V2.0 新增: 更新上下文中的帖子内容
   */
  async updateContextWithForumPosts(postsContent) {
    try {
      console.log('[Forum Manager] 开始在第1楼层追加帖子内容...');
      if (!window.mobileContextEditor) throw new Error('上下文编辑器未就绪');

      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) {
        const newContent = `<!-- FORUM_CONTENT_START -->\n${postsContent.trim()}\n<!-- FORUM_CONTENT_END -->`;
        await window.mobileContextEditor.addMessage(newContent, false, '论坛系统');
        console.log('[Forum Manager] ✅ 帖子内容已作为新消息添加');
        return true;
      }

      const firstMessage = chatData.messages[0];
      const originalContent = firstMessage.mes || '';
      const forumContentRegex = /(<!-- FORUM_CONTENT_START -->[\s\S]*?)(<!-- FORUM_CONTENT_END -->)/;
      const match = originalContent.match(forumContentRegex);

      let newContent;
      if (match) {
        newContent = match[1] + '\n\n' + postsContent.trim() + '\n' + match[2];
        newContent = originalContent.replace(forumContentRegex, newContent);
      } else {
        newContent = originalContent + `\n\n<!-- FORUM_CONTENT_START -->\n${postsContent.trim()}\n<!-- FORUM_CONTENT_END -->`;
      }

      await window.mobileContextEditor.modifyMessage(0, newContent.trim());

      console.log('[Forum Manager] ✅ 帖子内容已追加到上下文');
      return true;
    } catch (error) {
      console.error('[Forum Manager] 追加帖子内容失败:', error);
      return false;
    }
  }

  /**
   * 获取当前聊天数据
   */
  async getCurrentChatData() {
    try {
      if (window.mobileContextEditor) {
        return window.mobileContextEditor.getCurrentChatData();
      } else if (window.MobileContext) {
        return await window.MobileContext.loadChatToEditor();
      } else {
        throw new Error('上下文编辑器未就绪');
      }
    } catch (error) {
      console.error('[Forum Manager] 获取聊天数据失败:', error);
      throw error;
    }
  }

  /**
   * 调用论坛API (旧版，现在由 callPostsForSectionAPI 和 callForumStructureAPI 替代)
   */
  async callForumAPI(chatData) {
    // 这个方法可以保留作为内部逻辑，或者直接废弃
    // 为了平滑过渡，我们让它默认调用 callPostsForSectionAPI
    const sectionName = this.forumStructure?.sections[0]?.name || '默认板块';
    return this.callPostsForSectionAPI(chatData, sectionName);
  }

  /**
   * 构建上下文信息
   */
  buildContextInfo(chatData) {
    let contextInfo = `角色: ${chatData.characterName || '未知'}\n`;
    contextInfo += `消息数量: ${chatData.messages.length}\n\n`;

    const messages = chatData.messages;
    const selectedMessages = [];

    if (messages.length > 0 && messages[0].mes && messages[0].mes.trim()) {
      let firstFloorContent = messages[0].mes;
      const forumRegex = /<!-- FORUM_CONTENT_START -->([\s\S]*?)<!-- FORUM_CONTENT_END -->/;
      const forumMatch = firstFloorContent.match(forumRegex);
      const hasForumContent = !!forumMatch;
      if (hasForumContent) {
        firstFloorContent = forumMatch[1].trim();
      }
      selectedMessages.push({ ...messages[0], mes: firstFloorContent, floor: 1, isFirstFloor: true, hasForumContent: hasForumContent });
    }

    const lastFiveMessages = messages.slice(-3);
    lastFiveMessages.forEach(msg => {
      if (messages.indexOf(msg) !== 0) {
        selectedMessages.push({ ...msg, floor: messages.indexOf(msg) + 1, isRecentMessage: true });
      }
    });

    const uniqueMessages = [];
    const addedIndices = new Set();
    selectedMessages.forEach(msg => {
      const originalIndex = messages.findIndex(m => m === msg || (m.mes === msg.mes && m.is_user === msg.is_user));
      if (!addedIndices.has(originalIndex)) {
        addedIndices.add(originalIndex);
        uniqueMessages.push({ ...msg, originalIndex });
      }
    });
    uniqueMessages.sort((a, b) => a.originalIndex - b.originalIndex);

    const userMessages = uniqueMessages.filter(msg => msg.is_user);
    const userForumPosts = userMessages.filter(msg => msg.isFirstFloor && msg.hasForumContent);
    const userReplies = userMessages.filter(msg => msg.mes && msg.mes.trim() && !(msg.isFirstFloor && msg.hasForumContent));

    contextInfo += '选择的对话内容:\n';
    if (userForumPosts.length > 0 || userReplies.length > 0) {
      contextInfo += '\n⭐ 【重点关注：用户论坛参与模式】\n';
      if (userForumPosts.length > 0) {
        contextInfo += '👤 用户的发帖内容：\n';
        userForumPosts.forEach(msg => { contextInfo += `  📝 [用户发帖] ${msg.mes}\n`; });
        contextInfo += '\n';
      }
      if (userReplies.length > 0) {
        contextInfo += '💬 用户的回帖内容：\n';
        userReplies.forEach(msg => { contextInfo += `  💭 [用户回复] ${msg.mes}\n`; });
        contextInfo += '\n';
      }
      contextInfo += '⚠️ 生成论坛内容时请特别注意延续和呼应用户的发帖风格、话题偏好和互动模式！\n\n';
    }

    contextInfo += '完整对话记录:\n';
    uniqueMessages.forEach(msg => {
      const speaker = msg.is_user ? '👤用户' : `🤖${chatData.characterName || '角色'}`;
      let floorInfo = msg.isFirstFloor ? (msg.hasForumContent ? '[第1楼层-含论坛]' : '[第1楼层]') : (msg.isRecentMessage ? '[最近消息]' : '');
      let attentionMark = msg.is_user ? '⭐ ' : '';
      contextInfo += `${attentionMark}${speaker}${floorInfo}: ${msg.mes}\n`;
    });

    return contextInfo;
  }

  /**
   * V2.0 调整: updateContextWithForum 现在是一个通用入口
   */
  async updateContextWithForum(content) {
    // 根据内容判断是结构还是帖子
    if (content.includes('[论坛信息|') && content.includes('[板块列表|')) {
      return this.updateContextWithForumStructure(content);
    } else {
      return this.updateContextWithForumPosts(content);
    }
  }


  /**
   * 智能合并论坛内容 (保留原有逻辑)
   */
  async mergeForumContent(existingForumContent, newForumContent) {
    try {
      const existingContentMatch = existingForumContent.match(/<!-- FORUM_CONTENT_START -->\s*【论坛热议】\s*([\s\S]*?)\s*---\s*\[由论坛管理器自动生成\]\s*<!-- FORUM_CONTENT_END -->/);
      const existingContent = existingContentMatch ? existingContentMatch[1].trim() : '';
      const existingData = this.parseForumContent(existingContent);
      const newData = this.parseForumContent(newForumContent);
      const mergedThreads = new Map();
      const mergedReplies = new Map();
      existingData.threads.forEach(thread => {
        mergedThreads.set(thread.id, thread);
        mergedReplies.set(thread.id, existingData.replies[thread.id] || []);
      });
      const currentTime = new Date();
      newData.threads.forEach(newThread => {
        if (!mergedThreads.has(newThread.id)) {
          newThread.timestamp = currentTime.toLocaleString();
          newThread.latestActivityTime = currentTime;
          mergedThreads.set(newThread.id, newThread);
          mergedReplies.set(newThread.id, []);
        }
      });
      newData.threads.forEach(newThread => {
        const newThreadReplies = newData.replies[newThread.id] || [];
        const existingReplies = mergedReplies.get(newThread.id) || [];
        const allReplies = [...existingReplies];
        newThreadReplies.forEach(newReply => {
          const isDuplicate = allReplies.some(existingReply => existingReply.author === newReply.author && existingReply.content.includes(newReply.content.substring(0, 20)));
          if (!isDuplicate) {
            newReply.timestamp = currentTime.toLocaleString();
            newReply.sortTimestamp = currentTime.getTime();
            allReplies.push(newReply);
            if (mergedThreads.has(newThread.id)) {
              const existingThread = mergedThreads.get(newThread.id);
              existingThread.latestActivityTime = currentTime;
              existingThread.timestamp = currentTime.toLocaleString();
            }
          }
        });
        mergedReplies.set(newThread.id, allReplies);
      });
      return this.buildForumContent(mergedThreads, mergedReplies);
    } catch (error) {
      console.error('[Forum Manager] ❌ 合并论坛内容失败:', error);
      return newForumContent;
    }
  }

  /**
   * 解析论坛内容 (保留原有逻辑)
   */
  parseForumContent(forumContent) {
    const threads = [];
    const replies = {};
    if (!forumContent || forumContent.trim() === '') return { threads, replies };
    const titleRegex = /\[标题\|([^|]+)\|([^|]+)\|([^|]+)\|([^\]]+)\]/g;
    const replyRegex = /\[回复\|([^|]+)\|([^|]+)\|([^\]]+)\]/g;
    const subReplyRegex = /\[楼中楼\|([^|]+)\|([^|]+)\|([^|]+)\|([^\]]+)\]/g;
    let match;
    let threadIndex = 0;
    while ((match = titleRegex.exec(forumContent)) !== null) {
      const baseTime = new Date('2024-01-01 10:00:00');
      const threadTime = new Date(baseTime.getTime() + threadIndex * 60000);
      const thread = { id: match[2], author: match[1], title: match[3], content: match[4], timestamp: threadTime.toLocaleString(), latestActivityTime: threadTime };
      threads.push(thread);
      replies[thread.id] = [];
      threadIndex++;
    }
    let replyIndex = 0;
    while ((match = replyRegex.exec(forumContent)) !== null) {
      const baseTime = new Date('2024-01-01 11:00:00');
      const replyTime = new Date(baseTime.getTime() + replyIndex * 30000);
      const reply = { id: `reply_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`, threadId: match[2], author: match[1], content: match[3], timestamp: replyTime.toLocaleString(), type: 'reply', subReplies: [] };
      if (replies[reply.threadId]) {
        replies[reply.threadId].push(reply);
        const thread = threads.find(t => t.id === reply.threadId);
        if (thread && replyTime > thread.latestActivityTime) thread.latestActivityTime = replyTime;
      }
      replyIndex++;
    }
    let subReplyIndex = 0;
    while ((match = subReplyRegex.exec(forumContent)) !== null) {
      const baseTime = new Date('2024-01-01 12:00:00');
      const subReplyTime = new Date(baseTime.getTime() + subReplyIndex * 15000);
      const subReply = { id: `subreply_${Date.now()}_${Math.random().toString(36).substring(2, 11)}`, threadId: match[2], author: match[1], content: match[4], parentFloor: match[3], timestamp: subReplyTime.toLocaleString(), type: 'subreply' };
      if (replies[subReply.threadId]) {
        const parentReply = replies[subReply.threadId].find(r => r.author === subReply.parentFloor);
        if (parentReply) {
          if (!parentReply.subReplies) parentReply.subReplies = [];
          parentReply.subReplies.push(subReply);
        } else {
          subReply.type = 'reply';
          subReply.subReplies = [];
          replies[subReply.threadId].push(subReply);
        }
        const thread = threads.find(t => t.id === subReply.threadId);
        if (thread && subReplyTime > thread.latestActivityTime) thread.latestActivityTime = subReplyTime;
      }
      subReplyIndex++;
    }
    return { threads, replies };
  }

  /**
   * 构建论坛内容 (保留原有逻辑)
   */
  buildForumContent(threadsMap, repliesMap) {
    let content = '';
    const threadsWithActivity = Array.from(threadsMap.values()).map(thread => {
      const threadReplies = repliesMap.get(thread.id) || [];
      let latestActivityTime = new Date(thread.timestamp);
      threadReplies.forEach(reply => {
        const replyTime = new Date(reply.timestamp);
        if (replyTime > latestActivityTime) latestActivityTime = replyTime;
        if (reply.subReplies && reply.subReplies.length > 0) {
          reply.subReplies.forEach(subReply => {
            const subReplyTime = new Date(subReply.timestamp);
            if (subReplyTime > latestActivityTime) latestActivityTime = subReplyTime;
          });
        }
      });
      return { ...thread, latestActivityTime: latestActivityTime };
    });
    const sortedThreads = threadsWithActivity.sort((a, b) => new Date(b.latestActivityTime) - new Date(a.latestActivityTime));
    sortedThreads.forEach(thread => {
      content += `[标题|${thread.author}|${thread.id}|${thread.title}|${thread.content}]\n\n`;
      const threadReplies = repliesMap.get(thread.id) || [];
      threadReplies.forEach(reply => {
        content += `[回复|${reply.author}|${reply.threadId}|${reply.content}]\n`;
        if (reply.subReplies && reply.subReplies.length > 0) {
          reply.subReplies.forEach(subReply => {
            content += `[楼中楼|${subReply.author}|${subReply.threadId}|${subReply.parentFloor}|${subReply.content}]\n`;
          });
        }
      });
      content += '\n';
    });
    return content.trim();
  }

  // ... (保留所有其他的旧方法，如 getCurrentForumContent, clearForumContent, sendReplyToAPI, checkAutoGenerate, etc.)
  // 这些方法现在的功能是正确的，但它们的操作对象（整个论坛内容）的内部结构已经变得更复杂了。

  async getCurrentForumContent() {
    try {
      if (!window.mobileContextEditor) throw new Error('上下文编辑器未就绪');
      const chatData = window.mobileContextEditor.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) return '';
      const firstMessage = chatData.messages[0];
      if (!firstMessage || !firstMessage.mes) return '';
      const forumRegex = /<!-- FORUM_CONTENT_START -->\s*【论坛热议】\s*([\s\S]*?)\s*---\s*\[由论坛管理器自动生成\]\s*<!-- FORUM_CONTENT_END -->/;
      const match = firstMessage.mes.match(forumRegex);
      return match ? match[1].trim() : '';
    } catch (error) {
      console.error('[Forum Manager] 获取当前论坛内容失败:', error);
      return '';
    }
  }

  /**
   * V2.1 修改: 清除论坛内容，并根据参数决定是否清除结构
   * @param {boolean} clearStructure - 如果为true，则连同论坛结构一起清除
   */
  async clearForumContent(clearStructure = false) {
    try {
      this.updateStatus('正在清除论坛内容...', 'info');
      if (!window.mobileContextEditor) throw new Error('上下文编辑器未就绪');

      const chatData = await this.getCurrentChatData(); // 改为 await
      if (!chatData || !chatData.messages || chatData.messages.length === 0) {
        this.updateStatus('无数据可清除', 'warning');
        return;
      }

      const firstMessage = chatData.messages[0];
      if (firstMessage && firstMessage.mes) {
        let originalContent = firstMessage.mes;
        const forumRegex = /<!-- FORUM_CONTENT_START -->[\s\S]*?<!-- FORUM_CONTENT_END -->/;
        const structureRegex = /<!-- FORUM_STRUCTURE_START -->[\s\S]*?<!-- FORUM_STRUCTURE_END -->\n*/;

        let contentWasModified = false;

        // 1. 清除帖子内容
        if (forumRegex.test(originalContent)) {
          originalContent = originalContent.replace(forumRegex, '');
          contentWasModified = true;
        }

        // 2. 根据参数决定是否清除结构
        if (clearStructure && structureRegex.test(originalContent)) {
          originalContent = originalContent.replace(structureRegex, '');
          contentWasModified = true;
        }

        let cleanedContent = originalContent.trim();

        if (contentWasModified) {
          if (cleanedContent === '') {
            // 如果清除后消息为空，则删除整个消息
            await window.mobileContextEditor.deleteMessage(0);
            this.updateStatus('论坛内容已清除 (消息已删除)', 'success');
          } else {
            // 否则，只更新消息内容
            await window.mobileContextEditor.modifyMessage(0, cleanedContent);
            this.updateStatus('论坛内容已清除', 'success');
          }

          // 如果清除了结构，也要清除内存中的缓存
          if (clearStructure) {
            this.forumStructure = null;
            console.log('[Forum Manager] 论坛结构缓存已清除');
          }

        } else {
          this.updateStatus('未发现论坛内容可清除', 'warning');
        }
      } else {
        this.updateStatus('第1楼层消息为空', 'warning');
      }

      // 无论成功与否都应该重置处理状态
      this.isProcessing = false;
      if (window.forumAutoListener) window.forumAutoListener.isProcessingRequest = false;
      this.clearForumUICache();

    } catch (error) {
      console.error('[Forum Manager] 清除论坛内容失败:', error);
      this.updateStatus(`清除失败: ${error.message}`, 'error');
      this.isProcessing = false; // 确保在出错时也重置状态
      if (window.forumAutoListener) window.forumAutoListener.isProcessingRequest = false;
    }
  }

  async sendReplyToAPI(replyFormat, sectionName) {
    try {
      this.updateStatus('正在发送回复...', 'info');
      if (!window.mobileCustomAPIConfig || !window.mobileCustomAPIConfig.isAPIAvailable()) throw new Error('请先配置API');
      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) throw new Error('无法获取聊天数据');
      const contextInfo = this.buildContextInfo(chatData);
      const stylePrompt = window.forumStyles.getStylePrompt(this.currentSettings.selectedStyle, 'reply', sectionName);
      const userMessage = `请根据以下聊天记录和用户回复，生成包含用户回复和AI回复的完整论坛内容：\n\n${contextInfo}\n\n用户新发布的回复：\n${replyFormat}`;
      const messages = [{ role: 'system', content: stylePrompt }, { role: 'user', content: userMessage }];
      const response = await window.mobileCustomAPIConfig.callAPI(messages, { temperature: 0.8, max_tokens: 2000 });
      if (response && response.content) {
        const success = await this.safeUpdateContextWithForum(response.content);
        if (success) {
          this.updateStatus('回复已发送并更新论坛内容', 'success');
          this.clearForumUICache();
          return true;
        } else {
          throw new Error('更新论坛内容失败');
        }
      } else {
        throw new Error('API返回格式错误');
      }
    } catch (error) {
      console.error('❌ [回复API] 发送回复失败:', error);
      this.updateStatus(`发送回复失败: ${error.message}`, 'error');
      throw error;
    }
  }

  async sendPostToAPI(postFormat, sectionName) {
    try {
      this.updateStatus('正在发布帖子...', 'info');
      if (!window.mobileCustomAPIConfig || !window.mobileCustomAPIConfig.isAPIAvailable()) throw new Error('请先配置API');
      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) throw new Error('无法获取聊天数据');
      const contextInfo = this.buildContextInfo(chatData);
      const stylePrompt = window.forumStyles.getStylePrompt(this.currentSettings.selectedStyle, 'post', sectionName);
      const userMessage = `请根据以下聊天记录和用户发布的新帖子，更新论坛内容：\n\n${contextInfo}\n\n用户发布的新帖子：${postFormat}`;
      const messages = [{ role: 'system', content: stylePrompt }, { role: 'user', content: userMessage }];
      const response = await window.mobileCustomAPIConfig.callAPI(messages, { temperature: 0.8, max_tokens: 2000 });
      if (response && response.content) {
        const success = await this.safeUpdateContextWithForum(response.content);
        if (success) {
          this.updateStatus('帖子已发布并更新论坛内容', 'success');
          this.clearForumUICache();
          return true;
        } else {
          throw new Error('更新论坛内容失败');
        }
      } else {
        throw new Error('API返回格式错误');
      }
    } catch (error) {
      console.error('❌ [发帖API] 发布帖子失败:', error);
      this.updateStatus(`发布帖子失败: ${error.message}`, 'error');
      throw error;
    }
  }

  async insertReplyToFirstLayer(replyPrefix, replyFormat) {
    try {
      if (this.checkGenerationStatus()) return this.queueInsertion('reply', replyFormat, { replyPrefix, replyFormat });
      this.updateStatus('正在插入回复...', 'info');
      if (!window.mobileContextEditor) throw new Error('上下文编辑器未就绪');
      const chatData = window.mobileContextEditor.getCurrentChatData();
      if (!chatData || !chatData.messages || chatData.messages.length === 0) throw new Error('无数据可插入');
      const firstMessage = chatData.messages[0];
      let newContent = '';
      if (firstMessage && firstMessage.mes) {
        const originalContent = firstMessage.mes;
        const forumStartMarker = '<!-- FORUM_CONTENT_START -->';
        const forumEndMarker = '<!-- FORUM_CONTENT_END -->';
        const startIndex = originalContent.indexOf(forumStartMarker);
        const endIndex = originalContent.indexOf(forumEndMarker);
        if (startIndex !== -1 && endIndex !== -1) {
          const beforeForum = originalContent.substring(0, endIndex);
          const afterForum = originalContent.substring(endIndex);
          newContent = beforeForum + '\n\n' + replyPrefix + '\n' + replyFormat + '\n' + afterForum;
        } else {
          newContent = originalContent + '\n\n' + forumStartMarker + '\n\n' + replyPrefix + '\n' + replyFormat + '\n\n' + forumEndMarker;
        }
      } else {
        newContent = `<!-- FORUM_CONTENT_START -->\n\n${replyPrefix}\n${replyFormat}\n\n<!-- FORUM_CONTENT_END -->`;
      }
      const success = await window.mobileContextEditor.modifyMessage(0, newContent);
      if (success) {
        this.updateStatus('回复已插入到论坛内容区域', 'success');
        this.clearForumUICache();
        return true;
      } else {
        throw new Error('更新消息失败');
      }
    } catch (error) {
      console.error('[Forum Manager] 插入回复失败:', error);
      this.updateStatus(`插入回复失败: ${error.message}`, 'error');
      throw error;
    }
  }

  async checkAutoGenerate() {
    if (!this.currentSettings.autoUpdate || this.isProcessing) return false;
    if (window.forumAutoListener && window.forumAutoListener.isProcessingRequest) return false;
    try {
      const chatData = await this.getCurrentChatData();
      if (!chatData || !chatData.messages) return false;
      const currentCount = chatData.messages.length;
      const increment = currentCount - this.lastProcessedCount;
      if (increment >= this.currentSettings.threshold) {
        return await this.generateForumContent();
      } else {
        return false;
      }
    } catch (error) {
      console.error('[Forum Manager] 自动检查失败:', error);
      return false;
    }
  }

  updateStatus(message, type = 'info') {
    const statusEl = document.getElementById('forum-status');
    if (statusEl) {
      const colors = { info: '#3498db', success: '#27ae60', warning: '#f39c12', error: '#e74c3c' };
      statusEl.textContent = `状态: ${message}`;
      statusEl.style.color = colors[type] || colors.info;
    }
    console.log(`[Forum Manager] ${message}`);
  }

  saveSettings() {
    try {
      localStorage.setItem('mobile_forum_settings', JSON.stringify(this.currentSettings));
      console.log('[Forum Manager] 设置已保存');
    } catch (error) {
      console.error('[Forum Manager] 保存设置失败:', error);
    }
  }

  loadSettings() {
    try {
      const saved = localStorage.getItem('mobile_forum_settings');
      if (saved) {
        const parsed = JSON.parse(saved);
        this.currentSettings = { ...this.currentSettings, ...parsed };
        console.log('[Forum Manager] 设置已加载:', this.currentSettings);
      }
    } catch (error) {
      console.error('[Forum Manager] 加载设置失败:', error);
    }
  }

  registerConsoleCommands() {
    if (!window.MobileContext) window.MobileContext = {};
    window.MobileContext.generateForum = (force = true, sectionName = null) => this.generateForumContent(force, sectionName);
    window.MobileContext.forceGenerateForum = (sectionName = null) => this.generateForumContent(true, sectionName);
    window.MobileContext.autoGenerateForum = (sectionName = null) => this.generateForumContent(false, sectionName);
    window.MobileContext.generateForumStructure = () => this.generateForumContent(true, null); // 强制生成结构
    // ... [保留所有其他命令]
    console.log('🚀 [论坛管理器 v2.0] 控制台命令已注册');
  }

  clearForumUICache() {
    try {
      if (window.forumUI && window.forumUI.refreshThreadList) {
        window.forumUI.refreshThreadList();
      }
      if (window.mobileForumUI && window.mobileForumUI.refreshThreadList) {
        window.mobileForumUI.refreshThreadList();
      }
    } catch (error) {
      console.warn('[Forum Manager] 刷新论坛UI界面时出现警告:', error);
    }
  }

  // ... [保留所有其他旧方法]
  async safeUpdateContextWithForum(forumContent) {
    try {
      if (this.checkGenerationStatus()) {
        await this.waitForGenerationComplete();
      }
      if (this.checkGenerationStatus()) {
        return this.queueInsertion('forum_content', forumContent);
      }
      return await this.updateContextWithForum(forumContent);
    } catch (error) {
      console.error('[Forum Manager] 安全更新失败:', error);
      return false;
    }
  }

  checkGenerationStatus() {
    try {
      if (window.is_send_press === true) return true;
      const bodyElement = document.body;
      if (bodyElement && bodyElement.dataset.generating === 'true') return true;
      if (window.is_generation_stopped === false) return true;
      if (window.is_group_generating === true) return true;
      return false;
    } catch (error) {
      return false;
    }
  }

  async waitForGenerationComplete(timeout = this.maxWaitTime) {
    return new Promise(resolve => {
      const startTime = Date.now();
      const checkInterval = setInterval(() => {
        if (!this.checkGenerationStatus() || (Date.now() - startTime >= timeout)) {
          clearInterval(checkInterval);
          resolve(!this.checkGenerationStatus());
        }
      }, 500);
    });
  }

  async queueInsertion(type, content, additionalData = {}) {
    this.pendingInsertions.push({ id: Date.now(), type, content, additionalData });
    this.startInsertionQueueProcessor();
    return true;
  }

  startInsertionQueueProcessor() {
    if (this.isMonitoringGeneration) return;
    this.isMonitoringGeneration = true;
    this.generationCheckInterval = setInterval(async () => {
      await this.processInsertionQueue();
    }, 1000);
  }

  async processInsertionQueue() {
    if (this.pendingInsertions.length === 0) {
      this.stopInsertionQueueProcessor();
      return;
    }
    if (this.checkGenerationStatus()) return;
    const insertion = this.pendingInsertions.shift();
    if (!insertion) return;
    try {
      let success = false;
      switch (insertion.type) {
        case 'forum_content': success = await this.updateContextWithForum(insertion.content); break;
        case 'reply': success = await this.insertReplyToFirstLayer(insertion.additionalData.replyPrefix, insertion.additionalData.replyFormat); break;
      }
    } catch (error) {
      console.error('处理队列失败', error);
    }
  }

  stopInsertionQueueProcessor() {
    if (this.generationCheckInterval) {
      clearInterval(this.generationCheckInterval);
      this.generationCheckInterval = null;
    }
    this.isMonitoringGeneration = false;
  }

  getQueueStatus() {
    return {
      isMonitoring: this.isMonitoringGeneration,
      pendingCount: this.pendingInsertions.length,
      isGenerating: this.checkGenerationStatus(),
      queue: this.pendingInsertions,
    };
  }

  clearQueue() {
    this.pendingInsertions = [];
    this.stopInsertionQueueProcessor();
  }

  updateQueueStatusDisplay() {
    try {
      const generationStatusEl = document.getElementById('generation-status');
      const queueCountEl = document.getElementById('queue-count');
      if (generationStatusEl) {
        const isGenerating = this.checkGenerationStatus();
        generationStatusEl.textContent = isGenerating ? '🟠 正在生成' : '🟢 空闲';
        generationStatusEl.style.color = isGenerating ? '#f39c12' : '#27ae60';
      }
      if (queueCountEl) {
        queueCountEl.textContent = this.pendingInsertions.length;
        queueCountEl.style.color = this.pendingInsertions.length > 0 ? '#e74c3c' : '#95a5a6';
      }
    } catch (error) { }
  }

  startStatusUpdateTimer() {
    if (this.statusUpdateTimer) clearInterval(this.statusUpdateTimer);
    this.updateQueueStatusDisplay();
    this.statusUpdateTimer = setInterval(() => { this.updateQueueStatusDisplay(); }, 2000);
  }

  stopStatusUpdateTimer() {
    if (this.statusUpdateTimer) {
      clearInterval(this.statusUpdateTimer);
      this.statusUpdateTimer = null;
    }
  }

  async forceReset() {
    this.isProcessing = false;
    this.isMonitoringGeneration = false;
    if (this.generationCheckInterval) clearInterval(this.generationCheckInterval);
    if (this.statusUpdateTimer) clearTimeout(this.statusUpdateTimer);
    this.pendingInsertions = [];
    this.stopInsertionQueueProcessor();
    await this.resetMessageCounts();
    if (window.forumAutoListener) {
      window.forumAutoListener.isProcessingRequest = false;
      try {
        const chatData = await this.getCurrentChatData();
        if (chatData && chatData.messages && window.forumAutoListener) {
          const currentCount = chatData.messages.length;
          window.forumAutoListener.lastProcessedMessageCount = currentCount;
          window.forumAutoListener.lastMessageCount = currentCount;
        }
      } catch (err) { }
    }
    this.updateStatus('已强制重置所有状态', 'success');
    return true;
  }

  async fixBrowserCompatibility() {
    const userAgent = navigator.userAgent;
    const isSafari = /Safari/.test(userAgent) && !/Chrome/.test(userAgent);
    const isVia = /Via/.test(userAgent);
    if (isSafari || isVia) {
      this.isProcessing = false;
      if (window.forumAutoListener) window.forumAutoListener.isProcessingRequest = false;
      if (this.statusUpdateTimer) clearTimeout(this.statusUpdateTimer);
      this.updateStatus('Safari/Via兼容性修复完成', 'success');
      return true;
    }
    return false;
  }

  quickDiagnosis() {
    return {
      timestamp: new Date().toISOString(),
      browser: navigator.userAgent,
      states: {
        isProcessing: this.isProcessing,
        isMonitoringGeneration: this.isMonitoringGeneration,
        pendingInsertionsCount: this.pendingInsertions.length,
        lastProcessedCount: this.lastProcessedCount,
      },
      timers: {
        generationCheckInterval: !!this.generationCheckInterval,
        statusUpdateTimer: !!this.statusUpdateTimer,
      },
      autoListener: window.forumAutoListener ? window.forumAutoListener.getDebugInfo() : null,
    };
  }

  async resetMessageCounts() {
    try {
      const chatData = await this.getCurrentChatData();
      if (chatData && chatData.messages) {
        const currentCount = chatData.messages.length;
        this.lastProcessedCount = currentCount;
      }
    } catch (error) { }
  }

  getDebugInfo() {
    return {
      isInitialized: this.isInitialized,
      isProcessing: this.isProcessing,
      lastProcessedCount: this.lastProcessedCount,
      currentSettings: this.currentSettings,
      isMonitoringGeneration: this.isMonitoringGeneration,
      pendingInsertionsCount: this.pendingInsertions ? this.pendingInsertions.length : 0,
      autoListenerStatus: window.forumAutoListener ? window.forumAutoListener.getDebugInfo() : null,
    };
  }

  static getInstance() {
    if (!window.forumManager) {
      window.forumManager = new ForumManager();
    }
    return window.forumManager;
  }

  // 显示提示消息
  showToast(message, type = 'info') {
    const toast = document.createElement('div');
    toast.className = `backpack-toast ${type}`;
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
window.forumManager = ForumManager.getInstance();

// 智能初始化
function initializeForumManager() {
  if (window.forumManager && !window.forumManager.isInitialized) {
    console.log('[Forum Manager] 开始初始化论坛管理器...');
    window.forumManager.initialize();
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initializeForumManager);
} else {
  setTimeout(initializeForumManager, 0);
}

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ForumManager;
}