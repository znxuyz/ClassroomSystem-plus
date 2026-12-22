/* ============================================
   全域狀態
============================================ */
let state = {
  // 帳號與班級(雲端模式才有值)
  user: null,               // { uid, email, displayName, role }
  classId: null,            // 目前操作中的班級 id
  joinCode: null,           // 目前班級的加入代碼
  myClasses: [],            // 老師:所有班級清單 / 學生:所屬班級清單
  className: '',
  teacherName: '',
  privacyContact: '',   // 家長聯絡信箱,導師自己填(設定 → 資料與備份 → 隱私與學生資料)
  students: [],
  rules: DEFAULT_RULES.map(r => ({ ...r })),
  selectedStudentId: null,
  pendingPetSelection: null,
  pendingPetSpecies: null,
  // 課堂工具相關
  attendance: {},
  currentAttendanceDate: null,
  pickerHistory: [],
  pickerLastResult: [],
  // 班級管理相關
  seatingLayouts: [],
  currentLayout: null,
  groupSets: [],
  currentGroups: [],
  groupMode: 'byCount',
  // 計時器
  timer: {
    seconds: 300,
    initialSeconds: 300,
    running: false,
    intervalId: null,
    fullscreen: false
  },
  // 聯絡簿
  contactBook: {},          // { 'YYYY-MM-DD': { classNote, teacherMessage, studentNotes: {} } }
  currentContactDate: null,
  // 作業
  homework: [],             // [{ id, name, ..., submissionPoints, submissions, paid, archived }] paid = 誰已經領過分
  // 班級任務
  classTasks: [],           // [{ id, name, description, target, reward, completed, completedAt, claimedAmount }]
  // 商店相關紀錄(個人庫存放在 student.inventory)
  shopHistory: [],          // [{ studentId, itemId, time, price }]
  // 老師上架的兌換獎品
  shopItems: [],            // [{ id, name, icon, price, stock, description, active }]
  // 蜂巢戰紀題庫(含正確答案,只留在老師端)
  territoryQuestions: [], // [{ id, text, options, answer, difficulty }]
                          // 不存在主文件裡,開班時從 tqbank 分片讀進來
  tqRev: 0,               // 題庫版本。別台看到它變了才去重讀分片
  // 作業測驗題庫
  quizzes: [],              // [{ id, title, questions, status, dueDate, pointsPerQuestion }]
  // 守護獸技能:{ enabled, weeks, startAt }。預設關閉,老師自己決定何時開
  skills: { ...SKILL_DEFAULTS },
  // 已經在結算時吃掉的技能使用 { useId: 時間 },避免同一筆被套用兩次
  skillConsumed: {},
  // 蜂巢戰紀每週結算 { enabled, prizes, lastWeek, log }
  territoryWeekly: { ...TERRITORY_WEEKLY_DEFAULTS },
  // 出席分 { present, late } —— 老師自己設,0 = 不發
  attendanceAward: { ...ATTENDANCE_AWARD_DEFAULTS },
  // 遊戲大廳:{ enabled, price }。預設關閉
  arcade: { ...ARCADE_DEFAULTS },
  features: { off: {} },
  badgeLog: { t: 0, day: '', prev: '', at: '' },
  // 積木冒險的題目 [{ id, name, spec, solution, palette, points, status }]
  blockTasks: []
};
