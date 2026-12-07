export type Locale = 'en' | 'id' | 'ja';

export const LOCALE_LABELS: Record<Locale, string> = {
  en: 'EN',
  id: 'ID',
  ja: 'JA',
};

export interface Dictionary {
  nav: {
    overview: string;
    workbench: string;
    tools: string;
    docs: string;
    connectStudio: string;
  };
  hero: {
    eyebrow: string;
    title: string;
    subtitle: string;
    primaryCta: string;
    secondaryCta: string;
    quickInstallLabel: string;
    copied: string;
    copy: string;
    liveMode: string;
    sandboxMode: string;
    viewportHint: string;
  };
  metrics: {
    toolsCount: string;
    toolsLabel: string;
    latencyValue: string;
    latencyLabel: string;
    visionValue: string;
    visionLabel: string;
    clientsValue: string;
    clientsLabel: string;
  };
  actions: {
    heading: string;
    subheading: string;
    spawnBeacon: string;
    goldenHour: string;
    midnightNeon: string;
    sculptTerrain: string;
    captureFrame: string;
    spatialScan: string;
    resetScene: string;
    lastRpcLabel: string;
  };
  walkthrough: {
    eyebrow: string;
    heading: string;
    subheading: string;
    play: string;
    pause: string;
    stepOf: string;
    chapters: Array<{
      id: string;
      title: string;
      summary: string;
      tool: string;
      detail: string;
    }>;
  };
  architecture: {
    eyebrow: string;
    heading: string;
    subheading: string;
    nodes: Array<{
      label: string;
      title: string;
      detail: string;
    }>;
  };
  evidence: {
    eyebrow: string;
    heading: string;
    subheading: string;
    viewportTitle: string;
    viewportCaption: string;
    windowTitle: string;
    windowCaption: string;
  };
  clients: {
    eyebrow: string;
    heading: string;
    subheading: string;
    windows: string;
    macos: string;
    installCmdTitle: string;
  };
  catalog: {
    eyebrow: string;
    heading: string;
    subheading: string;
    searchPlaceholder: string;
    allCategories: string;
    runInPlayground: string;
    parameters: string;
    response: string;
    noParams: string;
  };
  workbench: {
    title: string;
    subtitle: string;
    bridgeOnline: string;
    bridgeOffline: string;
    explorerTitle: string;
    inspectorTitle: string;
    consoleTitle: string;
    executeTool: string;
    capturedFrame: string;
  };
  footer: {
    tagline: string;
    openSource: string;
    mcpSpec: string;
  };
}

export const DICTIONARIES: Record<Locale, Dictionary> = {
  en: {
    nav: {
      overview: 'Overview',
      workbench: '3D Workbench',
      tools: '52 + 1,288 Tools',
      docs: 'Client Setup',
      connectStudio: 'Open Workbench',
    },
    hero: {
      eyebrow: 'NATIVE MODEL CONTEXT PROTOCOL FOR ROBLOX STUDIO',
      title: 'Give AI agents real-time eyes and hands inside Roblox Studio.',
      subtitle:
        'Capture live 3D viewports and Studio IDE frames, control Desktop 2, dispatch 315 Ctrl/Shift/Alt shortcuts and mouse drags, sculpt terrain, edit Luau via ScriptEditorService, and publish via Open Cloud from Antigravity or any MCP client.',
      primaryCta: 'Launch 3D Workbench',
      secondaryCta: 'Browse 1,288+ Actions',
      quickInstallLabel: 'Register Studio Plugin + Antigravity MCP in one command',
      copied: 'Copied',
      copy: 'Copy',
      liveMode: 'LIVE STUDIO BRIDGE',
      sandboxMode: 'INTERACTIVE WEBGL SANDBOX',
      viewportHint: 'Drag to orbit. Scroll to zoom. Click any part to inspect CFrame.',
    },
    metrics: {
      toolsCount: '52 + 1,288',
      toolsLabel: 'Core MCP Tools + Studio Actions',
      latencyValue: '< 15 ms',
      latencyLabel: 'Loopback Long-Poll RTT',
      visionValue: '315+ Combos',
      visionLabel: 'Ctrl / Shift / Alt + Win32 Vision',
      clientsValue: '8 Clients',
      clientsLabel: 'Stdio & Streamable HTTP',
    },
    actions: {
      heading: 'Test live MCP mutations on the 3D scene',
      subheading: 'Every button dispatches a real MCP JSON-RPC tool call and renders the result immediately.',
      spawnBeacon: 'Spawn Signal Part',
      goldenHour: 'Lighting: Golden Hour',
      midnightNeon: 'Lighting: Midnight Lab',
      sculptTerrain: 'Toggle Terrain Ring',
      captureFrame: 'Capture Viewport PNG',
      spatialScan: 'Run Spatial Raycast',
      resetScene: 'Reset Observatory',
      lastRpcLabel: 'LAST JSON-RPC PAYLOAD',
    },
    walkthrough: {
      eyebrow: 'INTERACTIVE WALKTHROUGH',
      heading: 'Five stages from prompt to published Roblox place',
      subheading: 'Step through the complete live pipeline or play the automated reel.',
      play: 'Autoplay Reel',
      pause: 'Pause Reel',
      stepOf: 'Stage',
      chapters: [
        {
          id: 'handshake',
          title: '1. Native Shared-Broker Handshake',
          summary: 'Antigravity, Cursor, and Claude share a single authenticated localhost bridge on port 44755.',
          tool: 'studio_get_status',
          detail: 'Zero port collisions. Additional MCP stdio processes auto-promote to proxy clients.',
        },
        {
          id: 'vision',
          title: '2. Dual-Layer Visual Perception',
          summary: 'Captures PNG buffers via StudioCaptureService plus full Win32 IDE window frames.',
          tool: 'studio_capture_viewport',
          detail: 'Returns native MCP image blocks so multimodal models inspect 3D geometry and GUI layout directly.',
        },
        {
          id: 'world',
          title: '3. Atomic 3D World & Lighting',
          summary: 'Constructs multi-part assemblies, sculpts Terrain, and tunes Atmosphere with Undo safety.',
          tool: 'studio_build_composite',
          detail: 'Every mutation wraps ChangeHistoryService:TryBeginRecording for instant Ctrl+Z rollback.',
        },
        {
          id: 'scripts',
          title: '4. ScriptEditorService & Playtest Loop',
          summary: 'Writes Luau scripts without closing open editor tabs, runs simulation, and streams logs.',
          tool: 'studio_write_script',
          detail: 'Reads Output console errors live and patches Luau lines deterministically.',
        },
        {
          id: 'cloud',
          title: '5. RBXMX Export & Open Cloud Publish',
          summary: 'Serializes Studio models to .rbxmx XML and ships places or assets via Open Cloud v1/v2.',
          tool: 'cloud_publish_place',
          detail: 'Supports asset uploads, universe server restarts, and DataStore inspection.',
        },
      ],
    },
    architecture: {
      eyebrow: 'SYSTEM ARCHITECTURE',
      heading: 'Direct loopback telemetry without brittle file polling',
      subheading: 'Four cleanly isolated layers keep credentials safe and round-trip latency under 15ms.',
      nodes: [
        {
          label: '01 / AI CLIENTS',
          title: 'Antigravity, Claude, Cursor, Codex',
          detail: 'Connects over standard MCP stdio or Streamable HTTP (/mcp) with zero custom adapters.',
        },
        {
          label: '02 / SHARED BROKER',
          title: '127.0.0.1:44755 Authenticated Hub',
          detail: 'Enforces X-RoSight-Token on loopback, queues commands, and buffers live Studio logs.',
        },
        {
          label: '03 / VISUAL ENGINE',
          title: 'StudioCaptureService + Win32 Vision',
          detail: 'Captures viewport PNG buffers in-process and full IDE frames as a human sees them.',
        },
        {
          label: '04 / STUDIO PLUGIN',
          title: 'RoSight.lua Long-Poll Runtime',
          detail: 'Executes 3D edits, terrain, ScriptEditorService, and playtests inside Undo recordings.',
        },
      ],
    },
    evidence: {
      eyebrow: 'VERIFIED LIVE STUDIO CAPTURE',
      heading: 'Real screenshots captured directly from Roblox Studio',
      subheading: 'Unretouched PNG artifacts produced by our automated MCP verification suite.',
      viewportTitle: '3D Viewport Capture (RoSightObservatory)',
      viewportCaption: 'Captured right after studio_build_composite + studio_configure_lighting + studio_set_camera.',
      windowTitle: 'Full Studio IDE Desktop Capture',
      windowCaption: 'Shows live Explorer hierarchy, Properties panel, 3D Viewport, and RoSight telemetry widget.',
    },
    clients: {
      eyebrow: 'UNIVERSAL MCP COMPATIBILITY',
      heading: 'Drop-in configuration for every major AI coding environment',
      subheading: 'Works natively with Antigravity, Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Codex, and HTTP clients.',
      windows: 'Windows',
      macos: 'macOS / Linux',
      installCmdTitle: 'One-step local setup',
    },
    catalog: {
      eyebrow: '52 CORE TOOLS + 1,288 STUDIO ACTIONS',
      heading: 'Complete Roblox Studio, Input & Open Cloud surface',
      subheading: 'Inspect Zod schemas and execute live JSON-RPC calls against the interactive sandbox or local Studio.',
      searchPlaceholder: 'Search tools by name or API (e.g. terrain, capture, script, cloud)...',
      allCategories: 'All',
      runInPlayground: 'Test in Playground',
      parameters: 'Input Parameters',
      response: 'Execution Output',
      noParams: 'No input parameters required.',
    },
    workbench: {
      title: 'RoSight Spatial Workbench',
      subtitle: 'Inspect the live 3D Workspace tree, adjust camera & lighting, and dispatch MCP tools in real time.',
      bridgeOnline: 'Local Studio Bridge Connected',
      bridgeOffline: 'WebGL Sandbox Mode (Open Studio locally for live sync)',
      explorerTitle: 'Workspace Explorer',
      inspectorTitle: 'MCP JSON-RPC Dispatch',
      consoleTitle: 'Studio Output Stream',
      executeTool: 'Dispatch Tool',
      capturedFrame: 'Captured PNG Frame',
    },
    footer: {
      tagline: 'Native real-time Model Context Protocol bridge for Roblox Studio.',
      openSource: 'MIT Licensed Open Source',
      mcpSpec: 'MCP 2025-03-26 Streamable HTTP + Stdio',
    },
  },
  id: {
    nav: {
      overview: 'Ringkasan',
      workbench: 'Workbench 3D',
      tools: '52 + 1.288 Tool',
      docs: 'Konfigurasi Klien',
      connectStudio: 'Buka Workbench',
    },
    hero: {
      eyebrow: 'MODEL CONTEXT PROTOCOL NATIVE UNTUK ROBLOX STUDIO',
      title: 'Berikan agen AI mata dan tangan real-time di dalam Roblox Studio.',
      subtitle:
        'Tangkap viewport 3D dan jendela penuh Studio secara langsung, kontrol Desktop 2, kirim 315 kombinasi shortcut Ctrl/Shift/Alt dan mouse drag, pahat terrain, edit Luau via ScriptEditorService, hingga publish Open Cloud dari Antigravity atau AI lain.',
      primaryCta: 'Buka Workbench 3D',
      secondaryCta: 'Jelajahi 1.288+ Aksi',
      quickInstallLabel: 'Pasang Plugin Studio + MCP Antigravity dalam satu perintah',
      copied: 'Tersalin',
      copy: 'Salin',
      liveMode: 'BRIDGE STUDIO AKTIF',
      sandboxMode: 'SANDBOX WEBGL INTERAKTIF',
      viewportHint: 'Seret untuk putar kamera. Gulir untuk zoom. Klik part untuk inspeksi CFrame.',
    },
    metrics: {
      toolsCount: '52 + 1.288',
      toolsLabel: 'Tool Inti MCP + Aksi Studio',
      latencyValue: '< 15 ms',
      latencyLabel: 'Latensi Loopback Long-Poll',
      visionValue: '315+ Kombo',
      visionLabel: 'Ctrl / Shift / Alt + Visi Win32',
      clientsValue: '8 Klien',
      clientsLabel: 'Stdio & Streamable HTTP',
    },
    actions: {
      heading: 'Uji mutasi MCP langsung pada scene 3D',
      subheading: 'Setiap tombol mengirim panggilan JSON-RPC MCP nyata dan memperbarui scene seketika.',
      spawnBeacon: 'Tambah Part Sinyal',
      goldenHour: 'Cahaya: Golden Hour',
      midnightNeon: 'Cahaya: Midnight Lab',
      sculptTerrain: 'Toggle Cincin Terrain',
      captureFrame: 'Tangkap PNG Viewport',
      spatialScan: 'Jalankan Raycast Spasial',
      resetScene: 'Reset Observatorium',
      lastRpcLabel: 'PAYLOAD JSON-RPC TERAKHIR',
    },
    walkthrough: {
      eyebrow: 'WALKTHROUGH INTERAKTIF',
      heading: 'Lima tahap dari prompt hingga place Roblox siap publish',
      subheading: 'Telusuri alur pipeline secara bertahap atau putar demo otomatis.',
      play: 'Putar Otomatis',
      pause: 'Jeda Demo',
      stepOf: 'Tahap',
      chapters: [
        {
          id: 'handshake',
          title: '1. Handshake Broker Bersama Native',
          summary: 'Antigravity, Cursor, dan Claude berbagi satu bridge terautentikasi di port 44755.',
          tool: 'studio_get_status',
          detail: 'Tanpa bentrok port. Proses stdio tambahan otomatis berjalan sebagai proxy client.',
        },
        {
          id: 'vision',
          title: '2. Persepsi Visual Dua Lapis',
          summary: 'Mengambil buffer PNG lewat StudioCaptureService serta tangkapan penuh jendela Studio.',
          tool: 'studio_capture_viewport',
          detail: 'Mengembalikan blok gambar MCP standar agar AI multimodal melihat langsung geometri 3D dan UI.',
        },
        {
          id: 'world',
          title: '3. Edit Dunia 3D & Pencahayaan Atomik',
          summary: 'Membangun model multi-part, memahat Terrain, dan mengatur Atmosphere dengan dukungan Undo.',
          tool: 'studio_build_composite',
          detail: 'Setiap perubahan dibungkus ChangeHistoryService agar Ctrl+Z selalu aman.',
        },
        {
          id: 'scripts',
          title: '4. ScriptEditorService & Siklus Playtest',
          summary: 'Menulis skrip Luau tanpa menutup tab editor, menjalankan simulasi, dan membaca Output.',
          tool: 'studio_write_script',
          detail: 'Menangkap log error secara real-time untuk perbaikan otomatis.',
        },
        {
          id: 'cloud',
          title: '5. Ekspor RBXMX & Publish Open Cloud',
          summary: 'Serialisasi model Studio ke XML .rbxmx serta upload aset dan publish place via Open Cloud.',
          tool: 'cloud_publish_place',
          detail: 'Mendukung upload aset, restart server universe, dan operasi DataStore v2.',
        },
      ],
    },
    architecture: {
      eyebrow: 'ARSITEKTUR SISTEM',
      heading: 'Telemetri loopback langsung tanpa polling file lambat',
      subheading: 'Empat lapisan terisolasi menjaga kredensial tetap lokal dengan latensi di bawah 15ms.',
      nodes: [
        {
          label: '01 / KLIEN AI',
          title: 'Antigravity, Claude, Cursor, Codex',
          detail: 'Terhubung melalui MCP stdio standar maupun Streamable HTTP (/mcp).',
        },
        {
          label: '02 / BROKER BERSAMA',
          title: 'Hub Terautentikasi 127.0.0.1:44755',
          detail: 'Memvalidasi X-RoSight-Token pada loopback dan menyinkronkan log konsol.',
        },
        {
          label: '03 / MESIN VISUAL',
          title: 'StudioCaptureService + Visi Win32',
          detail: 'Menangkap buffer PNG viewport dan tampilan penuh IDE persis seperti mata manusia.',
        },
        {
          label: '04 / PLUGIN STUDIO',
          title: 'Runtime Long-Poll RoSight.lua',
          detail: 'Mengeksekusi edit 3D, terrain, ScriptEditorService, dan playtest dengan Undo recording.',
        },
      ],
    },
    evidence: {
      eyebrow: 'BUKTI TANGKAPAN LANGSUNG STUDIO',
      heading: 'Screenshot nyata yang ditangkap langsung dari Roblox Studio',
      subheading: 'Artefak PNG asli hasil pengujian otomatis suite MCP RoSight.',
      viewportTitle: 'Tangkapan Viewport 3D (RoSightObservatory)',
      viewportCaption: 'Diambil langsung setelah studio_build_composite + studio_configure_lighting + studio_set_camera.',
      windowTitle: 'Tangkapan Jendela Penuh IDE Studio',
      windowCaption: 'Menampilkan Explorer, Properties, Viewport 3D, dan widget telemetri RoSight secara bersamaan.',
    },
    clients: {
      eyebrow: 'KOMPATIBILITAS MCP UNIVERSAL',
      heading: 'Konfigurasi siap pakai untuk berbagai aplikasi AI',
      subheading: 'Mendukung penuh Antigravity, Claude Desktop, Claude Code, Cursor, Windsurf, VS Code, Codex, dan HTTP.',
      windows: 'Windows',
      macos: 'macOS / Linux',
      installCmdTitle: 'Instalasi lokal satu langkah',
    },
    catalog: {
      eyebrow: '52 TOOL INTI + 1.288 AKSI STUDIO',
      heading: 'Kendali penuh Roblox Studio, Input & Open Cloud API',
      subheading: 'Periksa skema parameter dan jalankan panggilan JSON-RPC langsung pada sandbox atau Studio lokal.',
      searchPlaceholder: 'Cari tool berdasarkan nama atau API (misal terrain, capture, script, cloud)...',
      allCategories: 'Semua',
      runInPlayground: 'Uji di Playground',
      parameters: 'Parameter Input',
      response: 'Output Eksekusi',
      noParams: 'Tidak memerlukan parameter input.',
    },
    workbench: {
      title: 'Workbench Spasial RoSight',
      subtitle: 'Inspeksi hierarki Workspace 3D, atur kamera & pencahayaan, dan kirim tool MCP secara real-time.',
      bridgeOnline: 'Bridge Studio Lokal Terhubung',
      bridgeOffline: 'Mode Sandbox WebGL (Jalankan Studio lokal untuk sinkronisasi langsung)',
      explorerTitle: 'Explorer Workspace',
      inspectorTitle: 'Eksekusi JSON-RPC MCP',
      consoleTitle: 'Aliran Output Studio',
      executeTool: 'Kirim Perintah',
      capturedFrame: 'Frame PNG Tertangkap',
    },
    footer: {
      tagline: 'Bridge Model Context Protocol real-time native untuk Roblox Studio.',
      openSource: 'Sumber Terbuka Lisensi MIT',
      mcpSpec: 'MCP 2025-03-26 Streamable HTTP + Stdio',
    },
  },
  ja: {
    nav: {
      overview: '概要',
      workbench: '3D ワークベンチ',
      tools: '52 + 1,288 ツール',
      docs: 'クライアント設定',
      connectStudio: 'ワークベンチを開く',
    },
    hero: {
      eyebrow: 'ROBLOX STUDIO ネイティブ MCP ブリッジ',
      title: 'AI エージェントに Roblox Studio のリアルタイムな目と手を。',
      subtitle:
        '3D ビューポートと Studio 画面をリアルタイム取得し、仮想デスクトップ 2 制御、315 種の Ctrl/Shift/Alt ショートカットやマウス操作、Terrain 造形、ScriptEditorService 編集、Open Cloud 公開までを実行します。',
      primaryCta: '3D ワークベンチを開く',
      secondaryCta: '1,288+ アクション一覧',
      quickInstallLabel: 'Studio プラグインと Antigravity MCP をワンコマンドで導入',
      copied: 'コピー済み',
      copy: 'コピー',
      liveMode: 'LIVE STUDIO 接続中',
      sandboxMode: 'インタラクティブ WEBGL サンドボックス',
      viewportHint: 'ドラッグで回転、スクロールで拡大縮小、パーツをクリックして CFrame を確認。',
    },
    metrics: {
      toolsCount: '52 + 1,288',
      toolsLabel: 'コア MCP ツール + Studio アクション',
      latencyValue: '< 15 ms',
      latencyLabel: 'ローカル Long-Poll RTT',
      visionValue: '315+ コンボ',
      visionLabel: 'Ctrl / Shift / Alt + Win32 視覚',
      clientsValue: '8 クライアント',
      clientsLabel: 'Stdio & Streamable HTTP',
    },
    actions: {
      heading: '3D シーン上で MCP ミューテーションを即時検証',
      subheading: '各ボタンが実際の MCP JSON-RPC リクエストを発行し、3D 空間を更新します。',
      spawnBeacon: 'シグナルパーツ生成',
      goldenHour: 'ライティング: 夕暮れ',
      midnightNeon: 'ライティング: 深夜ラボ',
      sculptTerrain: '地形リング切替',
      captureFrame: 'ビューポート PNG 取得',
      spatialScan: '空間レイキャスト実行',
      resetScene: 'シーン初期化',
      lastRpcLabel: '直近の JSON-RPC ペイロード',
    },
    walkthrough: {
      eyebrow: 'インタラクティブ・ウォークスルー',
      heading: 'プロンプトから公開までの 5 ステージ',
      subheading: 'ステップ単位の確認、または自動再生リールで全体フローを確認できます。',
      play: '自動再生',
      pause: '一時停止',
      stepOf: 'ステージ',
      chapters: [
        {
          id: 'handshake',
          title: '1. 共有ブローカーによるネイティブ接続',
          summary: 'Antigravity、Cursor、Claude がポート 44755 の単一認証ブリッジを共有します。',
          tool: 'studio_get_status',
          detail: 'ポート競合なしで複数 AI プロセスがプロキシクライアントとして協調動作します。',
        },
        {
          id: 'vision',
          title: '2. デュアルレイヤー視覚認識',
          summary: 'StudioCaptureService の PNG バッファと Win32 IDE 全体画面を取得します。',
          tool: 'studio_capture_viewport',
          detail: '標準 MCP 画像ブロックとして返却され、マルチモーダル AI が 3D 構図を直接認識します。',
        },
        {
          id: 'world',
          title: '3. アトミック 3D 編集と Undo 保護',
          summary: '複合モデル生成、Terrain 編集、Lighting 調整を Undo 履歴に記録して実行。',
          tool: 'studio_build_composite',
          detail: 'すべての変更を ChangeHistoryService でラップし、安全なロールバックを保証します。',
        },
        {
          id: 'scripts',
          title: '4. ScriptEditorService と実行ログ監視',
          summary: '開いているエディタと競合せず Luau を更新し、プレイテストログをリアルタイム取得。',
          tool: 'studio_write_script',
          detail: 'Output コンソールのエラーを自動回収し、迅速な修正ループを回します。',
        },
        {
          id: 'cloud',
          title: '5. RBXMX 出力と Open Cloud 公開',
          summary: '.rbxmx XML エクスポートに加え、Open Cloud v1/v2 でアセット登録やプレイス公開を実行。',
          tool: 'cloud_publish_place',
          detail: 'サーバー再起動や DataStore v2 の読み書きまで MCP から完結します。',
        },
      ],
    },
    architecture: {
      eyebrow: 'システムアーキテクチャ',
      heading: 'ファイル監視に頼らない低遅延ループバック通信',
      subheading: '4 層の責務分離により、認証情報をローカルに保ったまま 15ms 未満で応答します。',
      nodes: [
        {
          label: '01 / AI クライアント',
          title: 'Antigravity, Claude, Cursor, Codex',
          detail: '標準 MCP stdio または Streamable HTTP (/mcp) で即座に接続。',
        },
        {
          label: '02 / 共有ブローカー',
          title: '127.0.0.1:44755 認証ハブ',
          detail: 'X-RoSight-Token を検証し、コマンドとコンソールログを配信。',
        },
        {
          label: '03 / ビジョンエンジン',
          title: 'StudioCaptureService + Win32 視覚',
          detail: '3D ビューポートと IDE 画面全体を人間と同じ視点でキャプチャ。',
        },
        {
          label: '04 / STUDIO プラグイン',
          title: 'RoSight.lua Long-Poll ランタイム',
          detail: '3D 編集、Terrain、ScriptEditorService、プレイテストを Undo 対応で実行。',
        },
      ],
    },
    evidence: {
      eyebrow: '実機検証キャプチャ',
      heading: 'Roblox Studio 実機から直接取得したスクリーンショット',
      subheading: '自動検証スイートが生成した無加工の PNG 証跡です。',
      viewportTitle: '3D ビューポートキャプチャ (RoSightObservatory)',
      viewportCaption: 'studio_build_composite + studio_configure_lighting + studio_set_camera 実行直後に取得。',
      windowTitle: 'Roblox Studio IDE デスクトップ全体キャプチャ',
      windowCaption: 'Explorer、Properties、3D ビューポート、RoSight ウィジェットの同時表示を確認。',
    },
    clients: {
      eyebrow: 'ユニバーサル MCP 対応',
      heading: '主要 AI 開発環境向けの即戦力設定',
      subheading: 'Antigravity、Claude Desktop、Claude Code、Cursor、Windsurf、VS Code、Codex、HTTP に対応。',
      windows: 'Windows',
      macos: 'macOS / Linux',
      installCmdTitle: 'ワンステップ導入コマンド',
    },
    catalog: {
      eyebrow: '52 コアツール + 1,288 アクション',
      heading: 'Roblox Studio・入力操作・Open Cloud 全機能カタログ',
      subheading: 'パラメータ仕様の確認と JSON-RPC プレイグラウンドでの即時テストが可能です。',
      searchPlaceholder: 'ツール名や API で検索 (例: terrain, capture, script, cloud)...',
      allCategories: 'すべて',
      runInPlayground: 'テスト実行',
      parameters: '入力パラメータ',
      response: '実行結果',
      noParams: 'パラメータ不要。',
    },
    workbench: {
      title: 'RoSight 空間ワークベンチ',
      subtitle: '3D Workspace ツリーの閲覧、カメラ・ライティング調整、MCP ツール実行をリアルタイムに体験。',
      bridgeOnline: 'ローカル Studio ブリッジ接続済み',
      bridgeOffline: 'WebGL サンドボックスモード (ローカル Studio 起動で実機連携)',
      explorerTitle: 'Workspace エクスプローラー',
      inspectorTitle: 'MCP JSON-RPC ディスパッチ',
      consoleTitle: 'Studio Output ログ',
      executeTool: 'ツール実行',
      capturedFrame: '取得済み PNG フレーム',
    },
    footer: {
      tagline: 'Roblox Studio 向けネイティブリアルタイム MCP ブリッジ。',
      openSource: 'MIT ライセンス オープンソース',
      mcpSpec: 'MCP 2025-03-26 Streamable HTTP + Stdio',
    },
  },
};
