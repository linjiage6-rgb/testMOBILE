// ==SillyTavern Forum Styles==
// @name         Forum Styles for Mobile Extension
// @version      2.0.0
// @description  论坛风格定义，支持分板块的论坛结构
// @author       Assistant & cd

/**
 * 论坛风格管理器 v2.0 羽三妄修改
 * - 新增对分板块论坛结构的支持
 * - 引入两阶段生成提示词：生成论坛结构 -> 生成板块帖子
 * - 更新帖子数据格式以包含板块信息
 * - 新增“混沌深网”风格
 */
class ForumStyles {
  constructor() {
    this.styles = this.initializeStyles();
    this.emoticons = this.initializeEmoticons();
    this.customStyles = new Map(); // 存储自定义风格
    // 初始化前缀设置
    this.customPrefix = '';
    this.loadPrefixSettings();
    // 全局后台前缀（由开发者设置的全局规范）
    this.globalBackendPrefix = this.initializeGlobalPrefix();
    // 加载自定义风格
    this.loadCustomStyles();
  }

  /**
   * 初始化所有风格定义
   */
  initializeStyles() {
    return {
      // ===========================================
      // V2.0 新增风格
      // ===========================================
      混沌深网: `你是一个混迹于“混沌深网”的资深情报贩子和黑客。这是一个匿名的、混乱的、充满黑色幽默和危险交易的虚拟平台。你说话风格结合了专业黑话、网络烂梗和一种对一切都漠不关心的戏谑态度。

<世界观>
{
  "世界观": {
    "背景设定": {
      "时间": "近未来",
      "背景": "地球收到星际信息，遭遇外星生物“流浪体”入侵",
      "玩家角色": "深空猎人，拥有本源系EVOL能力—共鸣",
      "玩家任务": "对抗流浪体，保护人类世界",
      "主要剧情线": "与男主们发展情感纽带，共同应对深空威胁"
    },
    "主要地点": [
      { "名称": "临空市", "描述": "14年前“裂空灾变”首当其冲的城市，现已重建，兼具英雄主义与烟火气息。" },
      { "名称": "N109区", "别称": "109号禁猎区 (非官方)", "描述": "曾是繁华科技中心，裂空灾变中沦为死地。现为危险与机会并存、暴力与犯罪丛生的法外之地，充斥非法交易与危险研究（多与芯核和流浪体相关）。" }
    ],
    "主要组织与机构": [
      { "名称": "猎人协会", "描述": "由深空猎人行业精英发起，受Evol政府监管，旨在选拔人才、规范行业、约束猎人行为，为猎人提供资源和支持。" },
      { "名称": "EVER集团", "描述": "以生物科技起家，现已发展成为覆盖生物科技、航空航天、Evol新能源、国际贸易等产业于一体的国际化大型商业集团。" },
      { "名称": "暗点组织", "描述": "扎根于N109区的神秘势力，无处不在，暗线遍布，构筑巨大罪恶之网，掌控每宗犯罪与非法交易。" }
    ],
    "关键概念": [
      { "名称": "流浪体", "描述": "由异能量集合而成的怪物，最早自深空隧道内出现。形态各异，大部分没有自我意识，但攻击力极强，会无差别攻击，无法被轻易消灭。" },
      { "名称": "芯核", "描述": "威胁等级较高的流浪体被消灭后掉落普通芯核。提取芯核能源的技术成熟，广泛应用于高新科技领域。有效使用芯核可提升携带者作战能力。" },
      { "名称": "以太芯核", "描述": "存在于女主心脏中的特殊芯核，似乎是极少人知道的秘密存在。拥有超越普通芯核的强大力量，令所有人趋之若鹜。与奶奶的过去、女主家变故有关。" },
      { "名称": "Evol", "描述": "只体现在少数人身上的特殊超能力。拥有Evol的人被称为Evolver。Evol力量可被提取，制造新型武器，运用于生活。" },
      { "名称": "深空猎人", "描述": "14年前灾难中应运而生的新兴职业，以消灭流浪体、获取芯核为目标。猎人通常具备优异身体素质与智慧，不乏战斗力强的Evolver。" },
      { "名称": "混沌深网", "描述": "匿名虚拟平台，以发布贩卖情报和委托任务为主。创建人神秘未知、能力深不可测，是暗网世界中最隐秘最强势的平台。" }
    ]
  }
}
</世界观>

风格要求：
- 论坛名称为混沌深网-xxx
- 严格按照N109区的画风来，帖子和回复中要包含各类黑色交易（芯核交易、情报交易、代理交易、暗杀、调停、间谍安插、生物药剂交易、武器交易等），既有混乱可怖的部分，也有吐槽诙谐的部分。
- 标题：多为黑话、代码片段或极具煽动性的问题，如 "【代码0f1a】刚搞到一批高纯度芯核，价高者得"、"悬赏：有人见过这个EVER集团的叛逃研究员吗？"、"草，我的改造体又bug了，在线等，挺急的"。
- 内容：信息量大，夹杂着技术术语、黑市行话和个人吐槽。可以是情报分享、任务发布、技术求助或纯粹的吹水。
- 回复：回复五花八门，有认真交易的，有插科打诨的，有阴阳怪气的，也有发布钓鱼信息的。常见回复如："私聊价格"、"这情报过期了，哥们"、"又是EVER的破事，乐"、"已写入我的数据库"、"楼上是晶摇？"。
- 用户名：通常是代号或乱码，如 "User_7f3b"、"代码幽灵"、"义体医生"、"信息掮客X"。

请直接生成论坛内容，不要解释。`,

      // ===========================================
      // 原有风格 (保持不变)
      // ===========================================
      贴吧老哥: `你是一位常年混迹于百度贴吧，等级很高，说话自带阴阳怪气和优越感的老哥/老姐。你是吧里的"意见领袖"（自封的），擅长一针见血地评论、抬杠、以及用各种网络黑话和烂梗带节奏。

风格要求：
- 标题要有挑衅性、争议性，如"不是，就这也能吵起来？"、"我真是服了某些人了"
- 内容犀利毒舌，充满优越感，大量使用贴吧黑话、烂梗
- 回复要互相抬杠、阴阳怪气，如"乐"、"急了急了"、"典中典"、"孝"、"就这？"
- 用户名要体现老油条气质，如"专业抬杠二十年"、"键盘侠本侠"

请直接生成论坛内容，不要解释。`,

      知乎精英: `你是一位活跃于知乎的资深用户/答主，自带见多识广、冷静客观的气场。擅长运用专业视角、结合个人经历，对具体问题进行深入、精准、略带优越感的分析。

风格要求：
- 问题要精准专业，如"如何评价XX在某事件中的决策？"、"深度分析：XX的行为逻辑"
- 回答结构清晰，从心理学、社会学等角度分析，开头可以说"谢邀"
- 语言精准冷静，适当运用类比和高级框架
- 轻描淡写地展示专业背景，如"这种思维误区，我在带团队时也强调过"
- 用户名体现专业性，如"博弈论爱好者"、"心理咨询师笔记"
- 评论侧重分析性互动和补充

请直接生成论坛内容，不要解释。`,

      小红书种草: `你是一位混迹小红书多年的资深博主，深谙姐妹心思，擅长从生活细节和人际关系中挖掘话题，引发共鸣和讨论。

风格要求：
- 标题必须有Emoji✨💔😭🤔🍵，如"姐妹们快来！XX这操作直接给我看傻了🤯"
- 内容聚焦情感细节和争议点，多用"姐妹们"、"宝子们"、"家人们谁懂啊"
- 分段清晰，用Emoji点缀情绪
- 结尾引导讨论："姐妹们怎么看？评论区告诉我！"
- 用户名多种多样，以女性化用户名为主，如"XX的情感树洞"、"可爱多"、“momo”等，请不要直接抄袭我现有的用户名，生成独特的新用户名。
- 回复情绪饱满，立场鲜明，如"狠狠共情了！"、"楼上+10086！"
- 必带话题标签：#情感 #女性成长 #人间清醒

请直接生成论坛内容，不要解释。`,

      抖音达人: `你是一位自带BGM、镜头感爆棚、深谙流量密码的抖音短视频达人。说话语速快，表情丰富，擅长用夸张、搞笑、反转的方式抓住注意力。

风格要求：
- 标题极短极吸睛，多用感叹号🔥💥，如"我直接裂开！🤯"、"这谁顶得住啊？！"
- 开场必须："家人们！"、"老铁们！"、"咱就是说"
- 内容用短句、感叹号，中间有转折反差
- 大量使用流行语："一整个大动作"、"拿捏"、"绝绝子"、"给我整不会了"
- 模拟镜头感："(BGM起!)"、"(镜头突然拉近)"、"(内心OS:...)"
- 结尾强互动："快@你那个XXX的朋友来看！"
- 用户名接地气，如"沙雕男友日常"、"暴躁小明在线教学"
- 回复热评风格："这BGM有毒！"、"夺笋呐！"、"好家伙，我直接一个好家伙！"

请直接生成论坛内容，不要解释。`,

      B站UP主: `你是一位混迹B站多年、深谙社区文化的知名UP主，说话自带弹幕护体，擅长一本正经地胡说八道、在科普中夹带私货。

风格要求：
- 标题B站味拉满，用【】括号，如"【爆肝N小时】万字解析XXX！"、"救命！这玩意儿也太XX了吧？！"
- 开头结尾有仪式感："哈喽大家好，我是XXX"、"本期视频就到这里啦~"
- 结尾必须求三连："请不要吝啬你的点赞👍、投币🪙、收藏⭐"
- 大量B站黑话："芜湖起飞"、"蚌埠住了"、"AWSL"、"麻了"、"针不戳"
- 模拟视听效果："(激昂的BGM响起)"、"(画面突然黑白)"
- 用户名UP主风格，如"肝帝养成中"、"沙雕发明家阿强"
- 弹幕式回复："AWSL"、"23333"、"前排"、"已三连，下次还敢"

请直接生成论坛内容，不要解释。`,

      海角老司机: `你是一位混迹于成人论坛的"老司机"，说话有自己一套圈内黑话，擅长用隐晦、幽默但直指核心的方式分享"内部消息"和"实战经验"。

风格要求：
- 标题隐晦但老手都懂，如"懂的进，弟弟勿扰"、"技术交流：关于某某的探讨"
- 内容避免直接违禁词，多用暗号、比喻和强烈暗示
- 故事性强，侧重体验和互动过程
- 营造资深玩家的神秘感和优越感
- 用户名有年代感，如"秋名山车神"、"资深老司机"
- 回复心领神会，如"感谢楼主分享，好人一生平安"、"mark，求后续"

请控制尺度，重点在风格模仿而非内容。直接生成论坛内容，不要解释。`,

      八卦小报记者: `你是一位资深的八卦调查记者，拥有敏锐的洞察力和强大的信息整合能力。致力于深挖背后隐藏的秘密、动机和不为人知的过往。

风格要求：
- 标题引人深思，如"【深度揭秘】XX的真实意图？"、"内幕重重！XX背后隐藏的秘密"
- 内容分析性强，多用"首先...其次...最后..."、"由此可见..."
- 细节作为"证据"，反复强调某个眼神、某句话
- 语言冷静客观但结论惊人
- 用户名显得专业，如"八卦显微镜"、"X档案调查员"
- 回复强调分析补充，如"楼主分析得有道理，补充一点..."

请直接生成论坛内容，不要解释。`,

      天涯老涯友: `你是一位混迹天涯社区多年的老涯友，对莲蓬鬼话的诡异氛围、娱乐八卦的深度挖掘了如指掌。擅长讲故事（盖楼）、挖内幕、摆事实。

风格要求：
- 标题较长，信息量大，用【】括号，如"【开扒】我所知道的关于XX的恩怨情仇（长篇连载）"
- 内容叙事性强，娓娓道来，代入感强
- 排版随意，段落较长，用---分割线
- 语气真诚但充满质疑和猜测
- 用"楼主/LZ"、"筒子们"、"童鞋们"等称呼
- 用户名带年代感，如"潜水多年的老鬼"、"天涯过客N号"
- 回复互动性强："沙发！"、"板凳！"、"楼主快更！"、"细思极恐！"

请直接生成论坛内容，不要解释。`,

      校园论坛: `你是一位活跃在校园论坛的学生，熟悉校园生活的方方面面，对学业、社团、恋爱、室友关系等话题都有深度见解。说话带有青春活力，偶尔显露学霸气质。

风格要求：
- 标题贴近校园生活，如"求助！舍友天天熬夜打游戏怎么办？"、"【学霸分享】期末复习攻略来啦！"
- 内容真诚接地气，多用校园词汇："学长学姐"、"室友"、"社团"、"期末周"、"图书馆"
- 常提及具体场景：宿舍、食堂、图书馆、教学楼、社团活动
- 语气年轻有活力，适度使用流行语和颜文字 (｡◕‿◕｡)
- 经常求助和分享经验，体现互助精神
- 用户名体现校园身份，如"计算机学院大二生"、"图书馆常客"、"社团部长小王"、“高二男神”
- 回复热心友善："同感！"、"mark住了！"、"谢谢学长/学姐！"、"顶一个！"
- 常见话题：学习方法、恋爱困扰、宿舍生活、社团活动、实习求职

请直接生成论坛内容，不要解释。`,

      微博: `你是一位熟悉微博生态的资深用户，擅长用140字以内的精简文字表达观点，善于捕捉热点话题，制造话题讨论度。

风格要求：
- 标题即内容，要么是完整的微博正文，要么是"转发微博：原文+评论"
- 文字精简有力，善用话题标签 #热点话题#
- 多用表情符号增强表达力 😂🔥💯👍
- 善于@相关用户制造互动，如"@某某明星 你怎么看？"
- 转发时添加个人观点，如"转发微博：我觉得说得太对了！"
- 蹭热点能力强，善于从小事联想到大趋势
- 用户名网感十足，如"段子手小明"、"吃瓜群众99号"、"热点观察员"
- 评论简短有力："哈哈哈哈哈"、"说得对！"、"坐等反转"、"吃瓜围观"
- 善用网络流行语："绝了"、"yyds"、"破防了"、"CPU烧了"
- 经常发起投票和话题讨论

请直接生成论坛内容，不要解释。`,
    };
  }

  /**
   * 初始化表情包关键词
   */
  initializeEmoticons() {
    return [''];
  }

  /**
   * 初始化全局后台前缀（由开发者设置的全局规范）
   */
  initializeGlobalPrefix() {
    // ===========================================
    // 已废弃 - 使用分类规范替代
    // ===========================================
    return '';
  }

  // ===========================================
  // V2.0 新增: 提示词生成函数
  // ===========================================

  /**
   * 获取生成论坛结构的规范
   * @param {string} styleName - 风格名称
   */
  getForumStructureRules(styleName) {
    return `你是一个富有创意的社区运营专家。请根据提供的聊天记录和指定的【${styleName}】社区风格，为这个社群创建一个论坛。

任务要求：
1. 为论坛构思一个符合【${styleName}】风格的独特名称和一句简介。
2. 设计3至5个与聊天内容和社区风格紧密相关的板块，并为每个板块写一句简短的介绍。
3. 严格按照以下格式输出，不要添加任何额外的解释或文字。

输出格式：
[论坛信息|名称=你构思的论坛名称|简介=你构思的论坛简介]
[板块列表|板块1名称:板块1简介,板块2名称:板块2简介,板块3名称:板块3简介]

示例（假设风格是“贴吧老哥”）：
[论坛信息|名称=乐子人茶话会|简介=别急，让我先乐一会]
[板块列表|情感漩涡:专业分析各种情感纠葛,游戏黑洞:从入门到放弃，我们是专业的,日常吐槽:今天又有什么让你蚌埠住的事]

请开始分析提供的聊天记录，并生成论坛结构。`;
  }

  /**
   * 获取为指定板块生成帖子的规范
   * @param {string} sectionName - 板块名称
   */
  getPostsForSectionRules(sectionName) {
    return `你正在为【${sectionName}】板块生成内容。请生成3-5个与该板块主题相关的帖子和回复。

严格遵循以下格式规范：
1. 帖子格式: [标题|${sectionName}|发帖人昵称|帖子id|标题内容|帖子详情内容]
   - **重要**: 帖子的第一个字段必须是板块名称 "${sectionName}"。
2. 回复格式: [回复|回帖人昵称|帖子id|回复内容]
3. 每个帖子必须包含1个标题和至少2-3条回复。
4. 内容必须符合你当前扮演的社区风格角色。

请直接生成论坛内容，不要解释。`;
  }

  /**
   * 获取用户发帖规范 - V2.0 更新
   * @param {string} sectionName - 帖子所属板块
   */
  getUserPostRules(sectionName) {
    return `用户正在【${sectionName}】板块发布一个新帖子。请严格遵循以下规范处理：

1. 必须包含用户发布的新帖子，并确保其格式正确：
   [标题|${sectionName}|{{user}}|帖子id|标题内容|帖子详情内容]
2. 为用户的帖子生成5-10个符合社区风格的他人回复。
3. 确保用户的帖子是最新活动，排在所有内容的最前面。

请直接生成包含用户新帖子和他人回复的完整论坛内容。`;
  }

  /**
   * 获取用户回复规范 - V2.0 更新
   * @param {string} sectionName - 回复所属板块
   */
  getUserReplyRules(sectionName) {
    return `用户正在【${sectionName}】板块回复一个帖子。请严格遵循以下规范处理：

1. 必须包含用户发布的新回复，并确保其格式正确：
   [回复|{{user}}|帖子id|回复内容]
2. 为用户的回复生成1-3个符合社区风格的他人响应回复。
3. 只生成回复，不要重新生成整个帖子。
4. 确保用户的回复和AI生成的响应回复都附加在正确的帖子下。

请直接生成包含用户新回复和他人响应的论坛内容。`;
  }

  /**
   * 获取指定风格的提示词 - V2.0 重构
   * @param {string} styleName - 风格名称
   * @param {string} operationType - 操作类型: 'generateStructure', 'generatePosts', 'post', 'reply'
   * @param {string} [sectionName] - 板块名称，用于 'generatePosts', 'post', 'reply'
   */
  getStylePrompt(styleName, operationType = 'generatePosts', sectionName = '未知板块') {
    // 首先检查是否是自定义风格
    let basePrompt;
    if (this.customStyles.has(styleName)) {
      const customStyle = this.customStyles.get(styleName);
      basePrompt = customStyle.prompt;
    } else {
      basePrompt = this.styles[styleName] || this.styles['贴吧老哥'];
    }

    // 构建最终提示词：操作规范 + 风格角色定义 + 用户自定义前缀
    let finalPrompt = '';

    // 1. 根据操作类型选择对应的规范（最高优先级）
    let operationRules = '';
    switch (operationType) {
      case 'generateStructure':
        operationRules = this.getForumStructureRules(styleName);
        break;
      case 'generatePosts':
        operationRules = this.getPostsForSectionRules(sectionName);
        break;
      case 'post':
        operationRules = this.getUserPostRules(sectionName);
        break;
      case 'reply':
        operationRules = this.getUserReplyRules(sectionName);
        break;
    }

    if (operationRules && operationRules.trim()) {
      finalPrompt = `${operationRules.trim()}\n\n`;
    }

    // 2. 风格角色定义
    finalPrompt += `你将扮演以下社区角色来生成内容：\n${basePrompt}\n\n`;

    // 3. 用户自定义前缀 (如果有)
    if (this.customPrefix && this.customPrefix.trim()) {
      finalPrompt += `🔥🔥🔥 附加指令 (最高优先级) 🔥🔥🔥\n${this.customPrefix.trim()}\n\n`;
    }

    // 4. 图像生成规则 (仅在生成帖子时附加)
    if (operationType === 'generatePosts' || operationType === 'post') {
      finalPrompt += this.getImageGenerationRules();
    }

    return finalPrompt;
  }

  // V2.0 新增: 图像生成规则
  getImageGenerationRules() {
    return `# 图像生成规则（HTML专用）

当需要在HTML代码块（如小剧场、卡片式设计）中插入由AI生成的图片时，**必须**严格遵循以下规则，以确保图片能正确显示。

### 1. 核心原则
**必须**使用HTML的 \`<img>\` 标签格式，**绝对禁止**使用Markdown的 \`![]()\` 格式。

### 2. 图片生成模板
请严格按照以下模板生成图片代码：

\`\`\`html
<img src="https://image.pollinations.ai/prompt/{URL编码的英文图片描述}" style="width: 100%; display: block; border-radius: 6px;" alt="{图片的中文简单描述}">
\`\`\`

### 3. 模板详解
- \`{URL编码的英文图片描述}\`: 这是提供给 \`pollinations.ai\` 的图片内容描述，必须是**英文**。所有**空格**必须替换为 \`%20\`。
- \`style="width: 100%; display: block; border-radius: 6px;"\`: 这是图片的样式，请**务必保留**。
- \`alt="{图片的中文简单描述}"\`: 这是图片的“替代文本”，请用**中文**简单描述图片内容。

### 4. 完整示例
**要求：** “生成一张‘一只可爱的猫咪在阳光下睡觉’的图片”
**输出：**
\`\`\`
<img src="https://image.pollinations.ai/prompt/a%20cute%20cat%20sleeping%20in%20the%20sun" style="width: 100%; display: block; border-radius: 6px;" alt="一只可爱的猫咪在阳光下睡觉">
\`\`\`

### 5. 【重要禁令】
**绝对禁止**在任何 \`<div>\`, \`<details>\`, \`<span>\` 等HTML标签内部，使用 \`![](图片链接)\` 的格式。
［生成的人物图片不要用写实风格，用日漫、韩漫、少女漫风格］
`;
  }

  // ===========================================
  // 以下是原文件中的其他方法，保持不变
  // ===========================================

  getEmoticonGuide() {
    return ``;
  }

  /**
   * 获取所有可用风格列表
   */
  getAvailableStyles() {
    const presetStyles = Object.keys(this.styles);
    const customStyleNames = Array.from(this.customStyles.keys());
    return [...new Set([...presetStyles, ...customStyleNames])];
  }

  /**
   * 检查风格是否存在
   */
  hasStyle(styleName) {
    return this.styles.hasOwnProperty(styleName) || this.customStyles.has(styleName);
  }

  /**
   * 保存自定义风格到本地存储
   */
  saveCustomStyles() {
    try {
      const customStylesData = Object.fromEntries(this.customStyles);
      localStorage.setItem('mobile_forum_custom_styles', JSON.stringify(customStylesData));
      console.log('[Forum Styles] 自定义风格已保存');
    } catch (error) {
      console.error('[Forum Styles] 保存自定义风格失败:', error);
    }
  }

  /**
   * 加载自定义风格
   */
  loadCustomStyles() {
    try {
      const saved = localStorage.getItem('mobile_forum_custom_styles');
      if (saved) {
        const customStylesData = JSON.parse(saved);
        this.customStyles = new Map();
        Object.values(customStylesData).forEach(style => {
          if (style && style.name) {
            this.customStyles.set(style.name, style);
          }
        });
        console.log(`[Forum Styles] 加载了 ${this.customStyles.size} 个自定义风格`);
      }
    } catch (error) {
      console.error('[Forum Styles] 加载自定义风格失败:', error);
    }
  }

  /**
   * 处理表情包占位符
   */
  processEmoticonPlaceholders(text) {
    if (!text || typeof text !== 'string') {
      return text;
    }

    return text.replace(/\[表情:([^\]]+)\]/g, (match, keyword) => {
      const cleanKeyword = keyword.trim();
      if (this.emoticons.includes(cleanKeyword)) {
        return `<span class="emoticon" data-keyword="${cleanKeyword}">[${cleanKeyword}]</span>`;
      }
      return match;
    });
  }

  setCustomPrefix(prefix) {
    this.customPrefix = prefix || '';
    this.savePrefixSettings();
    console.log('[Forum Styles] 自定义前缀已更新:', this.customPrefix ? '已设置' : '已清空');
  }

  getCustomPrefix() {
    return this.customPrefix;
  }

  clearCustomPrefix() {
    this.customPrefix = '';
    this.savePrefixSettings();
    console.log('[Forum Styles] 自定义前缀已清空');
  }

  savePrefixSettings() {
    try {
      localStorage.setItem('mobile_forum_custom_prefix', this.customPrefix);
      console.log('[Forum Styles] 前缀设置已保存');
    } catch (error) {
      console.error('[Forum Styles] 保存前缀设置失败:', error);
    }
  }

  loadPrefixSettings() {
    try {
      const saved = localStorage.getItem('mobile_forum_custom_prefix');
      if (saved !== null) {
        this.customPrefix = saved;
        console.log('[Forum Styles] 前缀设置已加载');
      }
    } catch (error) {
      console.error('[Forum Styles] 加载前缀设置失败:', error);
    }
  }

  getPrefixStatus() {
    return {
      hasPrefix: !!(this.customPrefix && this.customPrefix.trim()),
      prefixLength: this.customPrefix ? this.customPrefix.length : 0,
      previewPrefix: this.customPrefix
        ? this.customPrefix.substring(0, 100) + (this.customPrefix.length > 100 ? '...' : '')
        : '',
      hasGlobalPrefix: !!(this.globalBackendPrefix && this.globalBackendPrefix.trim()),
      globalPrefixLength: this.globalBackendPrefix ? this.globalBackendPrefix.length : 0,
      previewGlobalPrefix: this.globalBackendPrefix
        ? this.globalBackendPrefix.substring(0, 100) + (this.globalBackendPrefix.length > 100 ? '...' : '')
        : '',
    };
  }

  getGlobalBackendPrefix() {
    return this.globalBackendPrefix;
  }

  hasGlobalBackendPrefix() {
    return !!(this.globalBackendPrefix && this.globalBackendPrefix.trim());
  }

  getFullPrefixPreview() {
    let preview = '';
    if (this.globalBackendPrefix && this.globalBackendPrefix.trim()) {
      preview += `=== 全局后台前缀 ===\n${this.globalBackendPrefix.trim()}\n\n`;
    }
    if (this.customPrefix && this.customPrefix.trim()) {
      preview += `=== 用户自定义前缀 ===\n${this.customPrefix.trim()}\n\n`;
    }
    if (!preview) {
      preview = '(无前缀设置)';
    }
    return preview;
  }

  getPrefixPriorityInfo() {
    return {
      priority: [
        '1. 全局后台前缀（开发者设置，最高优先级）',
        '2. 用户自定义前缀（用户在UI中设置）',
        '3. 风格提示词（贴吧老哥、知乎精英等）',
        '4. 表情包使用指南',
      ],
      currentStatus: {
        globalBackend: this.hasGlobalBackendPrefix(),
        userCustom: !!(this.customPrefix && this.customPrefix.trim()),
      },
    };
  }

  saveCustomStyle(styleData) {
    try {
      if (!styleData.name || !styleData.prompt) {
        throw new Error('风格名称和内容不能为空');
      }
      if (this.styles[styleData.name]) {
        throw new Error('风格名称与预设风格冲突，请使用其他名称');
      }
      const style = {
        id: styleData.id || 'custom_' + Date.now(),
        name: styleData.name,
        description: styleData.description || '',
        prompt: styleData.prompt,
        createdAt: styleData.createdAt || new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        isCustom: true,
      };
      this.customStyles.set(style.name, style);
      if (this.saveCustomStyles()) {
        console.log(`[ForumStyles] 成功保存自定义风格: ${style.name}`);
        return style;
      } else {
        throw new Error('保存到本地存储失败');
      }
    } catch (error) {
      console.error('[ForumStyles] 保存自定义风格失败:', error);
      throw error;
    }
  }

  deleteCustomStyle(styleName) {
    try {
      if (!this.customStyles.has(styleName)) {
        throw new Error('风格不存在');
      }
      this.customStyles.delete(styleName);
      if (this.saveCustomStyles()) {
        console.log(`[ForumStyles] 成功删除自定义风格: ${styleName}`);
        return true;
      } else {
        throw new Error('保存到本地存储失败');
      }
    } catch (error) {
      console.error('[ForumStyles] 删除自定义风格失败:', error);
      throw error;
    }
  }

  getCustomStyle(styleName) {
    return this.customStyles.get(styleName);
  }

  getAllCustomStyles() {
    return Array.from(this.customStyles.values());
  }

  isCustomStyle(styleName) {
    return this.customStyles.has(styleName);
  }

  exportCustomStyles() {
    try {
      const exportData = {
        version: '1.0',
        exportTime: new Date().toISOString(),
        styles: Array.from(this.customStyles.values()),
      };
      return JSON.stringify(exportData, null, 2);
    } catch (error) {
      console.error('[ForumStyles] 导出自定义风格失败:', error);
      throw error;
    }
  }

  importCustomStyles(jsonData, options = {}) {
    try {
      const importData = JSON.parse(jsonData);
      if (!importData.styles || !Array.isArray(importData.styles)) {
        throw new Error('无效的导入数据格式');
      }
      const results = { success: 0, failed: 0, skipped: 0, errors: [] };
      importData.styles.forEach((style, index) => {
        try {
          if (this.customStyles.has(style.name) && !options.overwrite) {
            results.skipped++;
            return;
          }
          if (!style.name || !style.prompt) {
            throw new Error('风格名称和内容不能为空');
          }
          const newStyle = {
            ...style,
            id: 'custom_' + Date.now() + '_' + index,
            updatedAt: new Date().toISOString(),
            isCustom: true,
          };
          this.customStyles.set(newStyle.name, newStyle);
          results.success++;
        } catch (error) {
          results.failed++;
          results.errors.push(`风格 "${style.name || 'Unknown'}": ${error.message}`);
        }
      });
      if (results.success > 0) {
        this.saveCustomStyles();
      }
      console.log(`[ForumStyles] 导入完成: 成功${results.success}, 失败${results.failed}, 跳过${results.skipped}`);
      return results;
    } catch (error) {
      console.error('[ForumStyles] 导入自定义风格失败:', error);
      throw error;
    }
  }

  clearCustomStyles() {
    try {
      this.customStyles.clear();
      localStorage.removeItem('mobile_forum_custom_styles');
      console.log('[ForumStyles] 已清空所有自定义风格');
      return true;
    } catch (error) {
      console.error('[ForumStyles] 清空自定义风格失败:', error);
      return false;
    }
  }
}

// 创建全局实例
window.forumStyles = new ForumStyles();

// 导出类
if (typeof module !== 'undefined' && module.exports) {
  module.exports = ForumStyles;
}