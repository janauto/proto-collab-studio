/* 只给本地原型用的示例数据：两个展示码，和新建时依次用的码（上线后码由服务器随机生成） */
const CODES0 = [
  { id: 'k7Qm2x', name: '展示架 · 品胜展厅', status: 'live', ver: 2, at: '11-30 17:42', stats: { scans: 128, today: 23, top: ['打车', '钉钉会议'] },
    title: 'PISEN Next', line: '背夹是随身入口，iPhone App 是管理中心，AI 是执行引擎。', sub: '少搜索、少切换应用，把事情真正往前推进。',
    blocks: ['keys', 'rec', 'ding', 'ride', 'price', 'badge', 'ai', 'pair'], off: [], trust: true, live: true, foot: '原型演示，功能以实际产品为准' },
  { id: 'Hp4tWz', name: '12 月客户拜访', status: 'draft', ver: 0, at: '', stats: null,
    title: 'PISEN Next', line: '背夹是随身入口，iPhone App 是管理中心，AI 是执行引擎。', sub: '',
    blocks: ['ding', 'ride', 'badge', 'keys'], off: ['rec', 'price', 'ai', 'pair'], trust: true, live: false, foot: '原型演示，功能以实际产品为准' },
];
const POOL = ['b9Xe3R', 'T2nVq8', 'm5Lc7Y', 'Wq3Zr6'];   // 新建展示码时依次用（上线后由服务器随机生成）
