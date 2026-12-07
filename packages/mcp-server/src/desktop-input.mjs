import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { findRobloxStudioExe, launchOrFocusStudio } from './desktop-vision.mjs';

const execFileAsync = promisify(execFile);

const MODIFIER_VKS = {
  ctrl: 0xa2, // VK_LCONTROL
  control: 0xa2,
  lctrl: 0xa2,
  rctrl: 0xa3,
  shift: 0xa0, // VK_LSHIFT
  lshift: 0xa0,
  rshift: 0xa1,
  alt: 0xa4, // VK_LMENU
  option: 0xa4,
  lalt: 0xa4,
  ralt: 0xa5,
  win: 0x5b, // VK_LWIN
  meta: 0x5b,
  cmd: 0x5b,
  super: 0x5b,
  lwin: 0x5b,
  rwin: 0x5c,
};

const MODIFIER_CANONICAL = {
  ctrl: 'Ctrl',
  control: 'Ctrl',
  lctrl: 'Ctrl',
  rctrl: 'Ctrl',
  shift: 'Shift',
  lshift: 'Shift',
  rshift: 'Shift',
  alt: 'Alt',
  option: 'Alt',
  lalt: 'Alt',
  ralt: 'Alt',
  win: 'Win',
  meta: 'Win',
  cmd: 'Win',
  super: 'Win',
  lwin: 'Win',
  rwin: 'Win',
};

const KEY_VKS = {
  backspace: 0x08,
  bksp: 0x08,
  tab: 0x09,
  enter: 0x0d,
  return: 0x0d,
  pause: 0x13,
  capslock: 0x14,
  esc: 0x1b,
  escape: 0x1b,
  space: 0x20,
  spacebar: 0x20,
  pageup: 0x21,
  pgup: 0x21,
  pagedown: 0x22,
  pgdn: 0x22,
  end: 0x23,
  home: 0x24,
  left: 0x25,
  arrowleft: 0x25,
  up: 0x26,
  arrowup: 0x26,
  right: 0x27,
  arrowright: 0x27,
  down: 0x28,
  arrowdown: 0x28,
  printscreen: 0x2c,
  prtsc: 0x2c,
  insert: 0x2d,
  ins: 0x2d,
  delete: 0x2e,
  del: 0x2e,
  numpad0: 0x60,
  numpad1: 0x61,
  numpad2: 0x62,
  numpad3: 0x63,
  numpad4: 0x64,
  numpad5: 0x65,
  numpad6: 0x66,
  numpad7: 0x67,
  numpad8: 0x68,
  numpad9: 0x69,
  multiply: 0x6a,
  add: 0x6b,
  subtract: 0x6d,
  decimal: 0x6e,
  divide: 0x6f,
  ';': 0xba,
  semicolon: 0xba,
  '=': 0xbb,
  equal: 0xbb,
  equals: 0xbb,
  plus: 0xbb,
  ',': 0xbc,
  comma: 0xbc,
  '-': 0xbd,
  minus: 0xbd,
  '.': 0xbe,
  period: 0xbe,
  '/': 0xbf,
  slash: 0xbf,
  '`': 0xc0,
  backquote: 0xc0,
  grave: 0xc0,
  '[': 0xdb,
  bracketleft: 0xdb,
  '\\': 0xdc,
  backslash: 0xdc,
  ']': 0xdd,
  bracketright: 0xdd,
  "'": 0xde,
  quote: 0xde,
};

for (let i = 0; i <= 9; i++) {
  KEY_VKS[String(i)] = 0x30 + i;
}
for (let c = 65; c <= 90; c++) {
  const ch = String.fromCharCode(c).toLowerCase();
  KEY_VKS[ch] = c;
}
for (let f = 1; f <= 24; f++) {
  KEY_VKS[`f${f}`] = 0x70 + (f - 1);
}

/**
 * Parses and validates a shortcut specification string such as "Ctrl+Shift+V" or "Shift+F5".
 */
export function parseShortcutSpec(shortcut, { allowDestructive = false } = {}) {
  if (typeof shortcut !== 'string' || !shortcut.trim()) {
    throw new Error('Shortcut string must be a non-empty string.');
  }
  const rawTokens = shortcut
    .split('+')
    .map((t) => t.trim())
    .filter(Boolean);

  if (rawTokens.length === 0) {
    throw new Error(`Invalid shortcut: ${shortcut}`);
  }

  const modifiers = [];
  const modSet = new Set();
  let primaryKey = null;
  let primaryVk = null;

  for (let i = 0; i < rawTokens.length; i++) {
    const raw = rawTokens[i];
    const lower = raw.toLowerCase();
    const isLast = i === rawTokens.length - 1;

    if (!isLast && MODIFIER_VKS[lower]) {
      const canon = MODIFIER_CANONICAL[lower];
      if (!modSet.has(canon)) {
        modSet.add(canon);
        modifiers.push({ name: canon, vk: MODIFIER_VKS[lower] });
      }
      continue;
    }

    if (isLast && MODIFIER_VKS[lower] && rawTokens.length === 1) {
      throw new Error(`Shortcut "${shortcut}" must include a primary key in addition to modifiers.`);
    }

    if (KEY_VKS[lower] !== undefined) {
      if (primaryVk !== null) {
        throw new Error(`Shortcut "${shortcut}" contains multiple primary keys.`);
      }
      primaryKey = raw.length === 1 ? raw.toUpperCase() : raw;
      primaryVk = KEY_VKS[lower];
      continue;
    }

    if (MODIFIER_VKS[lower]) {
      const canon = MODIFIER_CANONICAL[lower];
      if (!modSet.has(canon)) {
        modSet.add(canon);
        modifiers.push({ name: canon, vk: MODIFIER_VKS[lower] });
      }
      continue;
    }

    throw new Error(`Unknown key token "${raw}" in shortcut "${shortcut}".`);
  }

  if (primaryVk === null) {
    throw new Error(`Shortcut "${shortcut}" has no primary key.`);
  }

  const hasCtrl = modSet.has('Ctrl');
  const hasAlt = modSet.has('Alt');
  const hasWin = modSet.has('Win');
  const keyLower = primaryKey.toLowerCase();

  if (hasCtrl && hasAlt && (keyLower === 'delete' || keyLower === 'del')) {
    throw new Error('Blocked OS-level shortcut Ctrl+Alt+Delete.');
  }
  if (hasWin && (keyLower === 'l' || keyLower === 'r')) {
    throw new Error(`Blocked OS-level lock/run shortcut "${shortcut}".`);
  }
  if (hasAlt && keyLower === 'f4' && !allowDestructive) {
    throw new Error('Blocked Alt+F4 unless allowDestructive=true is explicitly passed.');
  }

  const canonicalParts = [...modifiers.map((m) => m.name), primaryKey];
  return {
    canonical: canonicalParts.join('+'),
    modifiers,
    primaryKey,
    primaryVk,
  };
}

const WIN32_INPUT_CSHARP = `
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;
using System.Threading;
using System.Windows.Automation;
using Microsoft.Win32;

public static class RoSightInput {
  [StructLayout(LayoutKind.Sequential)]
  public struct RECT { public int Left; public int Top; public int Right; public int Bottom; }

  [StructLayout(LayoutKind.Sequential)]
  public struct MOUSEINPUT {
    public int dx;
    public int dy;
    public uint mouseData;
    public uint dwFlags;
    public uint time;
    public IntPtr dwExtraInfo;
  }

  [StructLayout(LayoutKind.Sequential)]
  public struct KEYBDINPUT {
    public ushort wVk;
    public ushort wScan;
    public uint dwFlags;
    public uint time;
    public IntPtr dwExtraInfo;
  }

  [StructLayout(LayoutKind.Sequential)]
  public struct HARDWAREINPUT {
    public uint uMsg;
    public ushort wParamL;
    public ushort wParamH;
  }

  [StructLayout(LayoutKind.Explicit)]
  public struct INPUTUNION {
    [FieldOffset(0)] public MOUSEINPUT mi;
    [FieldOffset(0)] public KEYBDINPUT ki;
    [FieldOffset(0)] public HARDWAREINPUT hi;
  }

  [StructLayout(LayoutKind.Sequential)]
  public struct INPUT {
    public uint type;
    public INPUTUNION u;
  }

  public delegate bool EnumWindowsProc(IntPtr hWnd, IntPtr lParam);

  [DllImport("user32.dll")] public static extern bool SetProcessDpiAwarenessContext(IntPtr dpiFlag);
  [DllImport("user32.dll")] public static extern bool EnumWindows(EnumWindowsProc lpEnumFunc, IntPtr lParam);
  [DllImport("user32.dll")] public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint lpdwProcessId);
  [DllImport("user32.dll")] public static extern bool IsWindowVisible(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool ShowWindow(IntPtr hWnd, int nCmdShow);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll")] public static extern bool GetWindowRect(IntPtr hWnd, out RECT lpRect);
  [DllImport("user32.dll")] public static extern int GetWindowTextLength(IntPtr hWnd);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] public static extern int GetWindowText(IntPtr hWnd, StringBuilder lpString, int nMaxCount);
  [DllImport("user32.dll", SetLastError = true)] public static extern uint SendInput(uint nInputs, INPUT[] pInputs, int cbSize);
  [DllImport("user32.dll")] public static extern uint MapVirtualKey(uint uCode, uint uMapType);
  [DllImport("user32.dll")] public static extern bool SetCursorPos(int X, int Y);
  [DllImport("user32.dll")] public static extern int GetSystemMetrics(int nIndex);
  [DllImport("user32.dll")] public static extern void keybd_event(byte bVk, byte bScan, uint dwFlags, UIntPtr dwExtraInfo);
  [DllImport("kernel32.dll")] public static extern uint GetCurrentThreadId();
  [DllImport("user32.dll")] public static extern bool AttachThreadInput(uint idAttach, uint idAttachTo, bool fAttach);
  [DllImport("user32.dll")] public static extern bool BringWindowToTop(IntPtr hWnd);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr hWnd, uint Msg, IntPtr wParam, IntPtr lParam);
  [DllImport("user32.dll")] public static extern bool IsWindow(IntPtr hWnd);

  [ComImport]
  [InterfaceType(ComInterfaceType.InterfaceIsIUnknown)]
  [Guid("A5CD92FF-29BE-454C-8D04-D82879FB3F1B")]
  public interface IVirtualDesktopManager {
    bool IsWindowOnCurrentVirtualDesktop(IntPtr topLevelWindow);
    Guid GetWindowDesktopId(IntPtr topLevelWindow);
    void MoveWindowToDesktop(IntPtr topLevelWindow, [In] ref Guid desktopId);
  }

  private const uint INPUT_MOUSE = 0;
  private const uint INPUT_KEYBOARD = 1;
  private const uint KEYEVENTF_EXTENDEDKEY = 0x0001;
  private const uint KEYEVENTF_KEYUP = 0x0002;
  private const uint KEYEVENTF_UNICODE = 0x0004;

  private const uint MOUSEEVENTF_MOVE = 0x0001;
  private const uint MOUSEEVENTF_LEFTDOWN = 0x0002;
  private const uint MOUSEEVENTF_LEFTUP = 0x0004;
  private const uint MOUSEEVENTF_RIGHTDOWN = 0x0008;
  private const uint MOUSEEVENTF_RIGHTUP = 0x0010;
  private const uint MOUSEEVENTF_MIDDLEDOWN = 0x0020;
  private const uint MOUSEEVENTF_MIDDLEUP = 0x0040;
  private const uint MOUSEEVENTF_WHEEL = 0x0800;
  private const uint MOUSEEVENTF_VIRTUALDESK = 0x4000;
  private const uint MOUSEEVENTF_ABSOLUTE = 0x8000;

  static RoSightInput() {
    try { SetProcessDpiAwarenessContext((IntPtr)(-4)); } catch {}
  }

  private static string JsonEsc(string s) {
    if (s == null) return "";
    return s.Replace("\\\\", "\\\\\\\\").Replace("\\"", "\\\\\\"").Replace("\\r", "").Replace("\\n", " ");
  }

  private static bool IsExtendedVk(ushort vk) {
    return vk == 0x21 || vk == 0x22 || vk == 0x23 || vk == 0x24 ||
           vk == 0x25 || vk == 0x26 || vk == 0x27 || vk == 0x28 ||
           vk == 0x2D || vk == 0x2E || vk == 0x5B || vk == 0x5C ||
           vk == 0xA3 || vk == 0xA5 || vk == 0x6F;
  }

  private static INPUT MakeKeyInput(ushort vk, bool keyUp) {
    INPUT inp = new INPUT();
    inp.type = INPUT_KEYBOARD;
    inp.u.ki.wVk = vk;
    inp.u.ki.wScan = (ushort)MapVirtualKey(vk, 0);
    uint flags = 0;
    if (IsExtendedVk(vk)) flags |= KEYEVENTF_EXTENDEDKEY;
    if (keyUp) flags |= KEYEVENTF_KEYUP;
    inp.u.ki.dwFlags = flags;
    return inp;
  }

  public static void PressCombo(int[] modVks, int primaryVk, int holdMs, int repeat) {
    if (repeat < 1) repeat = 1;
    if (holdMs < 0) holdMs = 0;
    for (int r = 0; r < repeat; r++) {
      var downs = new List<INPUT>();
      if (modVks != null) {
        foreach (int mv in modVks) downs.Add(MakeKeyInput((ushort)mv, false));
      }
      downs.Add(MakeKeyInput((ushort)primaryVk, false));
      uint sentDown = SendInput((uint)downs.Count, downs.ToArray(), Marshal.SizeOf(typeof(INPUT)));
      if (sentDown == 0) {
        int err = Marshal.GetLastWin32Error();
        throw new Exception("SENDINPUT_FAILED_ERR_" + err);
      }

      if (holdMs > 0) Thread.Sleep(holdMs);

      var ups = new List<INPUT>();
      ups.Add(MakeKeyInput((ushort)primaryVk, true));
      if (modVks != null) {
        for (int i = modVks.Length - 1; i >= 0; i--) {
          ups.Add(MakeKeyInput((ushort)modVks[i], true));
        }
      }
      uint sentUp = SendInput((uint)ups.Count, ups.ToArray(), Marshal.SizeOf(typeof(INPUT)));
      if (sentUp == 0) {
        int err = Marshal.GetLastWin32Error();
        throw new Exception("SENDINPUT_KEYUP_FAILED_ERR_" + err);
      }
      if (r + 1 < repeat) Thread.Sleep(45);
    }
  }

  public static void SendUnicodeText(string text, int delayMs) {
    if (string.IsNullOrEmpty(text)) return;
    foreach (char ch in text) {
      INPUT[] pair = new INPUT[2];
      pair[0].type = INPUT_KEYBOARD;
      pair[0].u.ki.wVk = 0;
      pair[0].u.ki.wScan = (ushort)ch;
      pair[0].u.ki.dwFlags = KEYEVENTF_UNICODE;

      pair[1].type = INPUT_KEYBOARD;
      pair[1].u.ki.wVk = 0;
      pair[1].u.ki.wScan = (ushort)ch;
      pair[1].u.ki.dwFlags = KEYEVENTF_UNICODE | KEYEVENTF_KEYUP;

      uint sentText = SendInput(2, pair, Marshal.SizeOf(typeof(INPUT)));
      if (sentText == 0) {
        int err = Marshal.GetLastWin32Error();
        throw new Exception("SENDINPUT_TEXT_FAILED_ERR_" + err);
      }
      if (delayMs > 0) Thread.Sleep(delayMs);
    }
  }

  public static IntPtr FindStudioWindow(out uint foundPid) {
    foundPid = 0;
    var procs = Process.GetProcessesByName("RobloxStudioBeta");
    if (procs.Length == 0) return IntPtr.Zero;
    var pids = new HashSet<uint>();
    foreach (var p in procs) pids.Add((uint)p.Id);

    IntPtr best = IntPtr.Zero;
    long bestArea = 0;
    uint bestPid = 0;

    EnumWindows((hWnd, lParam) => {
      if (!IsWindowVisible(hWnd)) return true;
      uint pid;
      GetWindowThreadProcessId(hWnd, out pid);
      if (!pids.Contains(pid)) return true;
      int titleLen = GetWindowTextLength(hWnd);
      if (titleLen <= 0) return true;
      RECT r;
      if (!GetWindowRect(hWnd, out r)) return true;
      long w = Math.Max(0, r.Right - r.Left);
      long h = Math.Max(0, r.Bottom - r.Top);
      long area = w * h;
      if (w >= 400 && h >= 300 && area > bestArea) {
        bestArea = area;
        best = hWnd;
        bestPid = pid;
      }
      return true;
    }, IntPtr.Zero);

    if (best == IntPtr.Zero && procs[0].MainWindowHandle != IntPtr.Zero) {
      best = procs[0].MainWindowHandle;
      bestPid = (uint)procs[0].Id;
    }
    foundPid = bestPid;
    return best;
  }

  public static string GetWindowTitle(IntPtr hWnd) {
    int len = GetWindowTextLength(hWnd);
    if (len <= 0) return "";
    var sb = new StringBuilder(len + 2);
    GetWindowText(hWnd, sb, sb.Capacity);
    return sb.ToString();
  }

  public static bool FocusStudio() {
    uint pid;
    IntPtr hWnd = FindStudioWindow(out pid);
    if (hWnd == IntPtr.Zero) return false;
    if (IsIconic(hWnd)) ShowWindow(hWnd, 9);

    IntPtr fg = GetForegroundWindow();
    uint tmpPid = 0;
    uint fgThread = fg != IntPtr.Zero ? GetWindowThreadProcessId(fg, out tmpPid) : 0;
    uint curThread = GetCurrentThreadId();
    if (fgThread != 0 && fgThread != curThread) {
      AttachThreadInput(curThread, fgThread, true);
    }
    BringWindowToTop(hWnd);
    bool ok = SetForegroundWindow(hWnd);
    if (fgThread != 0 && fgThread != curThread) {
      AttachThreadInput(curThread, fgThread, false);
    }
    Thread.Sleep(60);
    return ok || GetForegroundWindow() == hWnd;
  }

  private static List<Guid> ReadDesktopGuids(out Guid currentGuid) {
    currentGuid = Guid.Empty;
    var list = new List<Guid>();
    using (var key = Registry.CurrentUser.OpenSubKey("Software\\\\Microsoft\\\\Windows\\\\CurrentVersion\\\\Explorer\\\\VirtualDesktops")) {
      if (key == null) return list;
      byte[] idsBytes = key.GetValue("VirtualDesktopIDs") as byte[];
      if (idsBytes != null) {
        for (int i = 0; i + 16 <= idsBytes.Length; i += 16) {
          byte[] slice = new byte[16];
          Array.Copy(idsBytes, i, slice, 0, 16);
          list.Add(new Guid(slice));
        }
      }
      byte[] curBytes = key.GetValue("CurrentVirtualDesktop") as byte[];
      if (curBytes != null && curBytes.Length == 16) {
        currentGuid = new Guid(curBytes);
      }
    }
    return list;
  }

  public static string GetDesktopStatus() {
    Guid curGuid;
    var list = ReadDesktopGuids(out curGuid);
    int currentIdx = 1;
    var sbDesk = new StringBuilder("[");
    for (int i = 0; i < list.Count; i++) {
      if (list[i] == curGuid) currentIdx = i + 1;
      if (i > 0) sbDesk.Append(",");
      sbDesk.AppendFormat("{{\\"index\\":{0},\\"guid\\":\\"{1}\\"}}", i + 1, list[i].ToString());
    }
    sbDesk.Append("]");

    uint pid;
    IntPtr hWnd = FindStudioWindow(out pid);
    bool studioFound = hWnd != IntPtr.Zero;
    string studioTitle = studioFound ? GetWindowTitle(hWnd) : "";
    int studioDesktop = -1;
    bool onCurrent = false;
    string comErr = "";

    if (studioFound) {
      try {
        Type vdmType = Type.GetTypeFromCLSID(new Guid("AA509086-5CA9-4C25-8F95-589D3C07B48A"));
        var vdm = (IVirtualDesktopManager)Activator.CreateInstance(vdmType);
        onCurrent = vdm.IsWindowOnCurrentVirtualDesktop(hWnd);
        Guid winDesk = vdm.GetWindowDesktopId(hWnd);
        for (int i = 0; i < list.Count; i++) {
          if (list[i] == winDesk) { studioDesktop = i + 1; break; }
        }
      } catch (Exception ex) {
        comErr = ex.Message;
      }
    }

    return String.Format(
      "{{\\"desktopCount\\":{0},\\"currentDesktop\\":{1},\\"desktops\\":{2},\\"studioFound\\":{3},\\"studioPid\\":{4},\\"studioTitle\\":\\"{5}\\",\\"studioDesktop\\":{6},\\"studioOnCurrentDesktop\\":{7},\\"comError\\":\\"{8}\\"}}",
      list.Count,
      currentIdx,
      sbDesk.ToString(),
      studioFound ? "true" : "false",
      pid,
      JsonEsc(studioTitle),
      studioDesktop,
      onCurrent ? "true" : "false",
      JsonEsc(comErr)
    );
  }

  public static string EnsureDesktop(int targetIndex) {
    if (targetIndex < 1) targetIndex = 1;
    if (targetIndex > 12) throw new Exception("targetIndex out of range (1..12)");
    Guid cur;
    var list = ReadDesktopGuids(out cur);
    int safety = 0;
    while (list.Count < targetIndex && safety < 12) {
      PressCombo(new int[] { 0x5B, 0xA2 }, 0x44, 45, 1); // Win+Ctrl+D
      Thread.Sleep(420);
      list = ReadDesktopGuids(out cur);
      safety++;
    }
    return GetDesktopStatus();
  }

  public static string SwitchDesktop(int targetIndex) {
    EnsureDesktop(targetIndex);
    Guid cur;
    var list = ReadDesktopGuids(out cur);
    int curIdx = 1;
    for (int i = 0; i < list.Count; i++) {
      if (list[i] == cur) { curIdx = i + 1; break; }
    }
    int delta = targetIndex - curIdx;
    string switchErr = "";
    try {
      if (delta > 0) {
        for (int s = 0; s < delta; s++) {
          PressCombo(new int[] { 0x5B, 0xA2 }, 0x27, 40, 1); // Win+Ctrl+Right
          Thread.Sleep(260);
        }
      } else if (delta < 0) {
        for (int s = 0; s < -delta; s++) {
          PressCombo(new int[] { 0x5B, 0xA2 }, 0x25, 40, 1); // Win+Ctrl+Left
          Thread.Sleep(260);
        }
      }
    } catch (Exception ex) {
      switchErr = ex.Message;
    }
    Thread.Sleep(220);
    Guid curAfterGuid;
    var afterList = ReadDesktopGuids(out curAfterGuid);
    int curAfter = 1;
    for (int i = 0; i < afterList.Count; i++) {
      if (afterList[i] == curAfterGuid) { curAfter = i + 1; break; }
    }
    bool switched = (curAfter == targetIndex);
    return String.Format(
      "{{\\"switched\\":{0},\\"switchError\\":\\"{1}\\",\\"status\\":{2}}}",
      switched ? "true" : "false",
      JsonEsc(switchErr),
      GetDesktopStatus()
    );
  }

  public static string MoveStudioToDesktop(int targetIndex) {
    EnsureDesktop(targetIndex);
    Guid cur;
    var list = ReadDesktopGuids(out cur);
    if (targetIndex < 1 || targetIndex > list.Count) throw new Exception("Invalid desktopIndex");
    Guid targetGuid = list[targetIndex - 1];

    uint pid;
    IntPtr hWnd = FindStudioWindow(out pid);
    if (hWnd == IntPtr.Zero) throw new Exception("NO_STUDIO_WINDOW");

    string moveResult = "moved";
    try {
      Type vdmType = Type.GetTypeFromCLSID(new Guid("AA509086-5CA9-4C25-8F95-589D3C07B48A"));
      var vdm = (IVirtualDesktopManager)Activator.CreateInstance(vdmType);
      vdm.MoveWindowToDesktop(hWnd, ref targetGuid);
    } catch (Exception ex) {
      moveResult = "com_rejected: " + ex.Message;
    }

    SwitchDesktop(targetIndex);
    FocusStudio();
    return String.Format("{{\\"moveResult\\":\\"{0}\\",\\"status\\":{1}}}", JsonEsc(moveResult), GetDesktopStatus());
  }

  private static void SendMouseAbs(int px, int py, uint flags, int wheelDelta) {
    int vLeft = GetSystemMetrics(76);
    int vTop = GetSystemMetrics(77);
    int vWidth = Math.Max(1, GetSystemMetrics(78));
    int vHeight = Math.Max(1, GetSystemMetrics(79));
    int ax = (int)Math.Round(((px - vLeft) * 65535.0) / Math.Max(1, vWidth - 1));
    int ay = (int)Math.Round(((py - vTop) * 65535.0) / Math.Max(1, vHeight - 1));

    SetCursorPos(px, py);
    INPUT[] arr = new INPUT[1];
    arr[0].type = INPUT_MOUSE;
    arr[0].u.mi.dx = ax;
    arr[0].u.mi.dy = ay;
    arr[0].u.mi.mouseData = unchecked((uint)wheelDelta);
    arr[0].u.mi.dwFlags = flags | MOUSEEVENTF_ABSOLUTE | MOUSEEVENTF_VIRTUALDESK;
    SendInput(1, arr, Marshal.SizeOf(typeof(INPUT)));
  }

  public static string MouseAction(
    string action,
    double nx, double ny, int pxOffset, int pyOffset, bool useNorm,
    double toNx, double toNy, int toPxOffset, int toPyOffset, bool useToNorm,
    int delta, int steps, int[] modVks, bool focusStudio
  ) {
    uint pid;
    IntPtr hWnd = FindStudioWindow(out pid);
    if (hWnd == IntPtr.Zero) throw new Exception("NO_STUDIO_WINDOW");
    if (focusStudio) FocusStudio();

    RECT r;
    if (!GetWindowRect(hWnd, out r)) throw new Exception("GET_RECT_FAILED");
    int winW = Math.Max(1, r.Right - r.Left);
    int winH = Math.Max(1, r.Bottom - r.Top);

    int sx = useNorm ? r.Left + (int)Math.Round(nx * winW) : r.Left + pxOffset;
    int sy = useNorm ? r.Top + (int)Math.Round(ny * winH) : r.Top + pyOffset;
    int ex = useToNorm ? r.Left + (int)Math.Round(toNx * winW) : r.Left + toPxOffset;
    int ey = useToNorm ? r.Top + (int)Math.Round(toNy * winH) : r.Top + toPyOffset;

    var modDown = new List<INPUT>();
    var modUp = new List<INPUT>();
    if (modVks != null && modVks.Length > 0) {
      foreach (int mv in modVks) modDown.Add(MakeKeyInput((ushort)mv, false));
      for (int i = modVks.Length - 1; i >= 0; i--) modUp.Add(MakeKeyInput((ushort)modVks[i], true));
      SendInput((uint)modDown.Count, modDown.ToArray(), Marshal.SizeOf(typeof(INPUT)));
      Thread.Sleep(25);
    }

    try {
      if (action == "move") {
        SendMouseAbs(sx, sy, MOUSEEVENTF_MOVE, 0);
      } else if (action == "click") {
        SendMouseAbs(sx, sy, MOUSEEVENTF_MOVE, 0);
        Thread.Sleep(20);
        SendMouseAbs(sx, sy, MOUSEEVENTF_LEFTDOWN, 0);
        Thread.Sleep(25);
        SendMouseAbs(sx, sy, MOUSEEVENTF_LEFTUP, 0);
      } else if (action == "double_click") {
        for (int i = 0; i < 2; i++) {
          SendMouseAbs(sx, sy, MOUSEEVENTF_MOVE, 0);
          SendMouseAbs(sx, sy, MOUSEEVENTF_LEFTDOWN, 0);
          Thread.Sleep(20);
          SendMouseAbs(sx, sy, MOUSEEVENTF_LEFTUP, 0);
          Thread.Sleep(60);
        }
      } else if (action == "right_click") {
        SendMouseAbs(sx, sy, MOUSEEVENTF_MOVE, 0);
        Thread.Sleep(20);
        SendMouseAbs(sx, sy, MOUSEEVENTF_RIGHTDOWN, 0);
        Thread.Sleep(25);
        SendMouseAbs(sx, sy, MOUSEEVENTF_RIGHTUP, 0);
      } else if (action == "middle_click") {
        SendMouseAbs(sx, sy, MOUSEEVENTF_MOVE, 0);
        Thread.Sleep(20);
        SendMouseAbs(sx, sy, MOUSEEVENTF_MIDDLEDOWN, 0);
        Thread.Sleep(25);
        SendMouseAbs(sx, sy, MOUSEEVENTF_MIDDLEUP, 0);
      } else if (action == "scroll") {
        SendMouseAbs(sx, sy, MOUSEEVENTF_MOVE, 0);
        Thread.Sleep(20);
        SendMouseAbs(sx, sy, MOUSEEVENTF_WHEEL, delta * 120);
      } else if (action == "drag") {
        if (steps < 1) steps = 1;
        if (steps > 60) steps = 60;
        SendMouseAbs(sx, sy, MOUSEEVENTF_MOVE, 0);
        Thread.Sleep(25);
        uint downFlag = MOUSEEVENTF_LEFTDOWN;
        uint upFlag = MOUSEEVENTF_LEFTUP;
        if (delta == 2) { downFlag = MOUSEEVENTF_RIGHTDOWN; upFlag = MOUSEEVENTF_RIGHTUP; }
        else if (delta == 3) { downFlag = MOUSEEVENTF_MIDDLEDOWN; upFlag = MOUSEEVENTF_MIDDLEUP; }
        SendMouseAbs(sx, sy, downFlag, 0);
        Thread.Sleep(35);
        for (int i = 1; i <= steps; i++) {
          int cx = sx + (int)Math.Round((ex - sx) * (i / (double)steps));
          int cy = sy + (int)Math.Round((ey - sy) * (i / (double)steps));
          SendMouseAbs(cx, cy, MOUSEEVENTF_MOVE, 0);
          Thread.Sleep(14);
        }
        Thread.Sleep(20);
        SendMouseAbs(ex, ey, upFlag, 0);
      }
    } finally {
      if (modUp.Count > 0) {
        Thread.Sleep(20);
        SendInput((uint)modUp.Count, modUp.ToArray(), Marshal.SizeOf(typeof(INPUT)));
      }
    }

    return String.Format(
      "{{\\"ok\\":true,\\"action\\":\\"{0}\\",\\"startX\\":{1},\\"startY\\":{2},\\"endX\\":{3},\\"endY\\":{4},\\"windowWidth\\":{5},\\"windowHeight\\":{6}}}",
      JsonEsc(action), sx, sy, ex, ey, winW, winH
    );
  }

  public static string DismissDialogs(string[] preferredButtons, bool closeFallback, string[] processNames, bool dryRunOnly) {
    if (processNames == null || processNames.Length == 0) {
      processNames = new string[] { "RobloxStudioBeta" };
    }
    int selfPid = Process.GetCurrentProcess().Id;
    var pids = new HashSet<uint>();
    foreach (string procName in processNames) {
      if (string.IsNullOrWhiteSpace(procName)) continue;
      foreach (var p in Process.GetProcessesByName(procName.Trim())) {
        if (p.Id != selfPid) pids.Add((uint)p.Id);
      }
    }
    if (pids.Count == 0) {
      return "{\\"ok\\":true,\\"studioRunning\\":false,\\"dialogsFound\\":0,\\"dismissed\\":[]}";
    }

    uint mainPid;
    IntPtr mainHwnd = FindStudioWindow(out mainPid);
    string mainTitle = mainHwnd != IntPtr.Zero ? GetWindowTitle(mainHwnd) : "";

    var dialogs = new List<IntPtr>();
    EnumWindows((hWnd, lParam) => {
      if (hWnd == mainHwnd) return true;
      if (!IsWindowVisible(hWnd)) return true;
      uint pid;
      GetWindowThreadProcessId(hWnd, out pid);
      if (!pids.Contains(pid)) return true;
      string t = GetWindowTitle(hWnd);
      if (string.IsNullOrWhiteSpace(t)) return true;
      RECT r;
      if (!GetWindowRect(hWnd, out r)) return true;
      int w = Math.Max(0, r.Right - r.Left);
      int h = Math.Max(0, r.Bottom - r.Top);
      if (w >= 160 && h >= 80 && !(w >= 950 && h >= 550 && t.Contains("Roblox Studio"))) {
        dialogs.Add(hWnd);
      }
      return true;
    }, IntPtr.Zero);

    var dismissedSb = new StringBuilder("[");
    int count = 0;
    foreach (IntPtr hDlg in dialogs) {
      string dlgTitle = GetWindowTitle(hDlg);
      string method = "none";
      string btnName = "";
      string dialogText = "";
      var availButtons = new List<string>();
      AutomationElement chosen = null;

      try {
        var root = AutomationElement.FromHandle(hDlg);
        if (root != null) {
          var texts = root.FindAll(TreeScope.Descendants, new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Text));
          var txtParts = new List<string>();
          for (int i = 0; i < texts.Count; i++) {
            string tn = (texts[i].Current.Name ?? "").Trim();
            if (!string.IsNullOrEmpty(tn)) txtParts.Add(tn);
          }
          dialogText = String.Join(" | ", txtParts.ToArray());

          var btns = root.FindAll(TreeScope.Descendants, new PropertyCondition(AutomationElement.ControlTypeProperty, ControlType.Button));
          for (int i = 0; i < btns.Count; i++) {
            string n = (btns[i].Current.Name ?? "").Trim();
            if (!string.IsNullOrEmpty(n)) availButtons.Add(n);
          }
          if (preferredButtons != null) {
            foreach (string pref in preferredButtons) {
              for (int i = 0; i < btns.Count; i++) {
                string n = (btns[i].Current.Name ?? "").Trim();
                if (string.Equals(n, pref, StringComparison.OrdinalIgnoreCase)) {
                  chosen = btns[i];
                  btnName = n;
                  break;
                }
              }
              if (chosen != null) break;
            }
          }

          if (dryRunOnly) {
            method = "dry_run";
          } else if (chosen != null) {
            bool closed = false;
            try { SetForegroundWindow(hDlg); Thread.Sleep(40); } catch {}

            // Strategy 1: UIAutomation InvokePattern on MTA thread
            try {
              object patObj;
              if (chosen.TryGetCurrentPattern(InvokePattern.Pattern, out patObj)) {
                var inv = (InvokePattern)patObj;
                var invErr = new Exception[1];
                var t = new Thread(new ThreadStart(() => {
                  try { inv.Invoke(); } catch (Exception ex) { invErr[0] = ex; }
                }));
                t.SetApartmentState(ApartmentState.MTA);
                t.Start();
                t.Join(1200);
                if (invErr[0] == null) {
                  method = "uia_invoke";
                  for (int w = 0; w < 10 && IsWindow(hDlg) && IsWindowVisible(hDlg); w++) Thread.Sleep(50);
                  closed = !IsWindow(hDlg) || !IsWindowVisible(hDlg);
                }
              }
            } catch {}

            // Strategy 2: Win32 BM_CLICK on button NativeWindowHandle
            if (!closed) {
              try {
                int nativeHwnd = chosen.Current.NativeWindowHandle;
                if (nativeHwnd != 0) {
                  PostMessage((IntPtr)nativeHwnd, 0x00F5, IntPtr.Zero, IntPtr.Zero);
                  method = "win32_bm_click";
                  for (int w = 0; w < 10 && IsWindow(hDlg) && IsWindowVisible(hDlg); w++) Thread.Sleep(50);
                  closed = !IsWindow(hDlg) || !IsWindowVisible(hDlg);
                }
              } catch {}
            }

            // Strategy 3: UIAutomation BoundingRectangle mouse click fallback (Qt / windowless buttons)
            if (!closed) {
              try {
                var rect = chosen.Current.BoundingRectangle;
                if (!rect.IsEmpty && rect.Width > 2 && rect.Height > 2) {
                  SetForegroundWindow(hDlg);
                  Thread.Sleep(50);
                  int cx = (int)Math.Round(rect.Left + rect.Width * 0.5);
                  int cy = (int)Math.Round(rect.Top + rect.Height * 0.5);
                  SendMouseAbs(cx, cy, MOUSEEVENTF_MOVE, 0);
                  Thread.Sleep(20);
                  SendMouseAbs(cx, cy, MOUSEEVENTF_LEFTDOWN, 0);
                  Thread.Sleep(25);
                  SendMouseAbs(cx, cy, MOUSEEVENTF_LEFTUP, 0);
                  method = "uia_click_fallback";
                  for (int w = 0; w < 10 && IsWindow(hDlg) && IsWindowVisible(hDlg); w++) Thread.Sleep(50);
                }
              } catch {}
            }
          }
        }
      } catch (Exception ex) {
        if (method == "none") method = "uia_err:" + ex.Message;
      }

      if (!dryRunOnly && (method == "none" || (IsWindow(hDlg) && IsWindowVisible(hDlg))) && closeFallback) {
        PostMessage(hDlg, 0x0010, IntPtr.Zero, IntPtr.Zero); // WM_CLOSE
        for (int w = 0; w < 8 && IsWindow(hDlg) && IsWindowVisible(hDlg); w++) Thread.Sleep(50);
        if (method == "none") method = "wm_close";
      }

      bool closedAfter = !IsWindow(hDlg) || !IsWindowVisible(hDlg);
      var btnJson = new StringBuilder("[");
      for (int i = 0; i < availButtons.Count; i++) {
        if (i > 0) btnJson.Append(",");
        btnJson.AppendFormat("\\"{0}\\"", JsonEsc(availButtons[i]));
      }
      btnJson.Append("]");

      if (count > 0) dismissedSb.Append(",");
      dismissedSb.AppendFormat(
        "{{\\"title\\":\\"{0}\\",\\"dialogText\\":\\"{1}\\",\\"availableButtons\\":{2},\\"method\\":\\"{3}\\",\\"button\\":\\"{4}\\",\\"closedAfterAction\\":{5}}}",
        JsonEsc(dlgTitle), JsonEsc(dialogText), btnJson.ToString(), JsonEsc(method), JsonEsc(btnName), closedAfter ? "true" : "false"
      );
      count++;
    }
    dismissedSb.Append("]");

    return String.Format(
      "{{\\"ok\\":true,\\"studioRunning\\":true,\\"mainWindowTitle\\":\\"{0}\\",\\"dialogsFound\\":{1},\\"dismissed\\":{2}}}",
      JsonEsc(mainTitle), dialogs.Count, dismissedSb.ToString()
    );
  }
}
`;

let cachedScriptPath = null;
let cachedHash = null;

function ensureInputHelperScript() {
  const scriptBody = [
    'param([string]$PayloadJson = "")',
    `$src = @'\n${WIN32_INPUT_CSHARP}\n'@`,
    'Add-Type -TypeDefinition $src -ReferencedAssemblies UIAutomationClient,UIAutomationTypes,WindowsBase -ErrorAction Stop',
    '$req = if ($PayloadJson) { $PayloadJson | ConvertFrom-Json } else { [pscustomobject]@{} }',
    '$cmd = $req.cmd',
    'if ($cmd -eq "desktop_status") { [RoSightInput]::GetDesktopStatus() }',
    'elseif ($cmd -eq "ensure_desktop") { [RoSightInput]::EnsureDesktop([int]$req.desktopIndex) }',
    'elseif ($cmd -eq "switch_desktop") { [RoSightInput]::SwitchDesktop([int]$req.desktopIndex) }',
    'elseif ($cmd -eq "move_studio_desktop") { [RoSightInput]::MoveStudioToDesktop([int]$req.desktopIndex) }',
    'elseif ($cmd -eq "shortcut") {',
    '  if ($req.focusStudio) {',
    '    $focused = [RoSightInput]::FocusStudio()',
    '    if (-not $focused) { throw "NO_STUDIO_WINDOW" }',
    '  }',
    '  $mods = @(); if ($req.modVks) { $mods = @($req.modVks | ForEach-Object { [int]$_ }) }',
    '  [RoSightInput]::PressCombo([int[]]$mods, [int]$req.primaryVk, [int]$req.holdMs, [int]$req.repeat)',
    '  Write-Output "{\\"ok\\":true,\\"focused\\":true}"',
    '}',
    'elseif ($cmd -eq "sequence") {',
    '  if ($req.focusStudio) {',
    '    $focused = [RoSightInput]::FocusStudio()',
    '    if (-not $focused) { throw "NO_STUDIO_WINDOW" }',
    '  }',
    '  foreach ($step in $req.steps) {',
    '    if ($step.type -eq "shortcut") {',
    '      $mods = @(); if ($step.modVks) { $mods = @($step.modVks | ForEach-Object { [int]$_ }) }',
    '      [RoSightInput]::PressCombo([int[]]$mods, [int]$step.primaryVk, [int]$step.holdMs, [int]$step.repeat)',
    '    } elseif ($step.type -eq "text") {',
    '      [RoSightInput]::SendUnicodeText([string]$step.text, [int]$step.delayMs)',
    '    } elseif ($step.type -eq "wait") {',
    '      Start-Sleep -Milliseconds ([int]$step.ms)',
    '    }',
    '  }',
    '  Write-Output "{\\"ok\\":true}"',
    '}',
    'elseif ($cmd -eq "mouse") {',
    '  $mods = @(); if ($req.modVks) { $mods = @($req.modVks | ForEach-Object { [int]$_ }) }',
    '  [RoSightInput]::MouseAction(',
    '    [string]$req.action,',
    '    [double]$req.nx, [double]$req.ny, [int]$req.x, [int]$req.y, [bool]$req.useNorm,',
    '    [double]$req.toNx, [double]$req.toNy, [int]$req.toX, [int]$req.toY, [bool]$req.useToNorm,',
    '    [int]$req.delta, [int]$req.steps, [int[]]$mods, [bool]$req.focusStudio',
    '  )',
    '}',
    'elseif ($cmd -eq "dismiss_dialogs") {',
    '  $btns = @(); if ($req.preferredButtons) { $btns = @($req.preferredButtons | ForEach-Object { [string]$_ }) }',
    '  $pnames = @(); if ($req.processNames) { $pnames = @($req.processNames | ForEach-Object { [string]$_ }) }',
    '  [RoSightInput]::DismissDialogs([string[]]$btns, [bool]$req.closeFallback, [string[]]$pnames, [bool]$req.dryRunInspect)',
    '}',
  ].join('\n');

  const hash = crypto.createHash('sha256').update(scriptBody).digest('hex');
  if (cachedScriptPath && cachedHash === hash && fs.existsSync(cachedScriptPath)) {
    return cachedScriptPath;
  }
  const dir = path.join(os.tmpdir(), 'rosight-win32');
  fs.mkdirSync(dir, { recursive: true });
  const scriptPath = path.join(dir, 'RoSightInput.ps1');
  const existing = fs.existsSync(scriptPath) ? fs.readFileSync(scriptPath, 'utf8') : null;
  if (existing !== scriptBody) {
    fs.writeFileSync(scriptPath, scriptBody, 'utf8');
  }
  cachedScriptPath = scriptPath;
  cachedHash = hash;
  return scriptPath;
}

async function runInputPs(payload, timeoutMs = 15_000) {
  if (process.platform !== 'win32') {
    throw new Error('Win32 desktop input automation is supported on Windows.');
  }
  const psScript = ensureInputHelperScript();
  const jsonPayload = JSON.stringify(payload);
  const { stdout, stderr } = await execFileAsync(
    'powershell.exe',
    ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-File', psScript, '-PayloadJson', jsonPayload],
    { maxBuffer: 4 * 1024 * 1024, timeout: timeoutMs }
  );
  const raw = stdout.trim();
  if (!raw) {
    throw new Error(`Win32 input helper produced empty output. ${stderr || ''}`.trim());
  }
  const lastLine = raw.split(/\r?\n/).pop();
  return JSON.parse(lastLine);
}

/**
 * Executes a keyboard shortcut (any Ctrl, Shift, Alt, Win combination) against Roblox Studio.
 */
export async function sendStudioShortcut({
  shortcut,
  holdMs = 35,
  repeat = 1,
  focusStudio = true,
  allowDestructive = false,
  dryRun = false,
} = {}) {
  const parsed = parseShortcutSpec(shortcut, { allowDestructive });
  const clampedHold = Math.max(0, Math.min(5000, Number(holdMs) || 35));
  const clampedRepeat = Math.max(1, Math.min(50, Number(repeat) || 1));

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      canonical: parsed.canonical,
      modifiers: parsed.modifiers,
      primaryKey: parsed.primaryKey,
      primaryVk: parsed.primaryVk,
      holdMs: clampedHold,
      repeat: clampedRepeat,
    };
  }

  const res = await runInputPs({
    cmd: 'shortcut',
    modVks: parsed.modifiers.map((m) => m.vk),
    primaryVk: parsed.primaryVk,
    holdMs: clampedHold,
    repeat: clampedRepeat,
    focusStudio: focusStudio !== false,
  });

  return {
    ok: true,
    shortcut: parsed.canonical,
    modifiers: parsed.modifiers.map((m) => m.name),
    key: parsed.primaryKey,
    holdMs: clampedHold,
    repeat: clampedRepeat,
    focused: Boolean(res.focused),
  };
}

/**
 * Sends a sequential batch of shortcuts, typed Unicode text, and pauses to Roblox Studio.
 */
export async function sendStudioKeySequence({ steps = [], focusStudio = true, dryRun = false } = {}) {
  if (!Array.isArray(steps) || steps.length === 0) {
    throw new Error('steps must be a non-empty array.');
  }
  if (steps.length > 100) {
    throw new Error('steps length exceeds maximum of 100.');
  }

  const compiled = steps.map((step) => {
    if (!step || typeof step !== 'object') {
      throw new Error('Each sequence step must be an object.');
    }
    if (step.type === 'shortcut') {
      const parsed = parseShortcutSpec(step.shortcut, { allowDestructive: Boolean(step.allowDestructive) });
      return {
        type: 'shortcut',
        canonical: parsed.canonical,
        modVks: parsed.modifiers.map((m) => m.vk),
        primaryVk: parsed.primaryVk,
        holdMs: Math.max(0, Math.min(5000, Number(step.holdMs) || 35)),
        repeat: Math.max(1, Math.min(50, Number(step.repeat) || 1)),
      };
    }
    if (step.type === 'text') {
      const txt = String(step.text ?? '');
      if (txt.length > 4000) throw new Error('Text step exceeds 4000 characters.');
      return {
        type: 'text',
        text: txt,
        delayMs: Math.max(0, Math.min(200, Number(step.delayMs) || 4)),
      };
    }
    if (step.type === 'wait') {
      return {
        type: 'wait',
        ms: Math.max(10, Math.min(10000, Number(step.ms) || 150)),
      };
    }
    throw new Error(`Unsupported sequence step type: ${step.type}`);
  });

  if (dryRun) {
    return { ok: true, dryRun: true, stepCount: compiled.length, steps: compiled };
  }

  await runInputPs(
    {
      cmd: 'sequence',
      focusStudio: focusStudio !== false,
      steps: compiled,
    },
    60_000
  );

  return {
    ok: true,
    stepCount: compiled.length,
    executed: compiled.map((s) => (s.type === 'shortcut' ? s.canonical : `${s.type}`)),
  };
}

/**
 * Performs human-equivalent mouse movements, clicks, drags (orbit/pan/box-select), or wheel scrolls on Studio.
 */
export async function sendStudioMouseAction({
  action = 'click',
  nx,
  ny,
  x = 0,
  y = 0,
  toNx,
  toNy,
  toX = 0,
  toY = 0,
  button = 'left',
  delta = 3,
  steps = 12,
  modifiers = [],
  focusStudio = true,
  dryRun = false,
} = {}) {
  const validActions = new Set(['move', 'click', 'double_click', 'right_click', 'middle_click', 'drag', 'scroll']);
  if (!validActions.has(action)) {
    throw new Error(`Invalid mouse action: ${action}`);
  }

  const modVks = [];
  const modNames = [];
  for (const m of modifiers || []) {
    const key = String(m).toLowerCase();
    if (!MODIFIER_VKS[key]) {
      throw new Error(`Unknown mouse modifier: ${m}`);
    }
    modVks.push(MODIFIER_VKS[key]);
    modNames.push(MODIFIER_CANONICAL[key]);
  }

  const useNorm = typeof nx === 'number' && typeof ny === 'number';
  const useToNorm = typeof toNx === 'number' && typeof toNy === 'number';

  let effectiveDelta = Number(delta) || 0;
  if (action === 'drag') {
    effectiveDelta = button === 'right' ? 2 : button === 'middle' ? 3 : 1;
  }

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      action,
      useNorm,
      nx,
      ny,
      x,
      y,
      modifiers: modNames,
      steps,
    };
  }

  const res = await runInputPs({
    cmd: 'mouse',
    action,
    nx: useNorm ? nx : 0.5,
    ny: useNorm ? ny : 0.5,
    x: Number(x) || 0,
    y: Number(y) || 0,
    useNorm,
    toNx: useToNorm ? toNx : 0.5,
    toNy: useToNorm ? toNy : 0.5,
    toX: Number(toX) || 0,
    toY: Number(toY) || 0,
    useToNorm,
    delta: effectiveDelta,
    steps: Math.max(1, Math.min(60, Number(steps) || 12)),
    modVks,
    focusStudio: focusStudio !== false,
  });

  return {
    ...res,
    modifiers: modNames,
  };
}

/**
 * Inspects, switches, creates, or launches Roblox Studio on a specific Windows Virtual Desktop (e.g. Desktop 2).
 */
export async function virtualDesktopAction({
  action = 'status',
  desktopIndex = 2,
  placePath,
  waitMs = 15_000,
} = {}) {
  const idx = Math.max(1, Math.min(12, Number(desktopIndex) || 2));

  switch (action) {
    case 'status':
      return await runInputPs({ cmd: 'desktop_status' });

    case 'ensure_desktop':
      return await runInputPs({ cmd: 'ensure_desktop', desktopIndex: idx });

    case 'switch':
      return await runInputPs({ cmd: 'switch_desktop', desktopIndex: idx });

    case 'move_studio_to_desktop':
      return await runInputPs({ cmd: 'move_studio_desktop', desktopIndex: idx });

    case 'launch_studio_on_desktop': {
      const exe = findRobloxStudioExe();
      if (!exe) {
        throw new Error('RobloxStudioBeta.exe was not found in %LOCALAPPDATA%\\Roblox\\Versions.');
      }
      const switched = await runInputPs({ cmd: 'switch_desktop', desktopIndex: idx });
      const launch = await launchOrFocusStudio({ placePath });
      const deadline = Date.now() + Math.max(3000, Math.min(60_000, Number(waitMs) || 15_000));
      let st = switched;
      while (Date.now() < deadline) {
        await new Promise((r) => setTimeout(r, 1200));
        st = await runInputPs({ cmd: 'desktop_status' });
        if (st.studioFound) break;
      }
      return {
        ok: true,
        targetDesktop: idx,
        launch,
        desktopStatus: st,
      };
    }

    default:
      throw new Error(`Unsupported virtual desktop action: ${action}`);
  }
}

/**
 * Finds and dismisses floating Roblox Studio Win32/Qt modal dialogs (e.g. Auto Recovery File Found)
 * using UI Automation button invocation with WM_CLOSE fallback.
 */
export async function dismissStudioDialogs({
  preferredButtons = ['Ignore', 'Dismiss', 'Cancel', 'Close', 'Not Now', 'OK'],
  closeFallback = true,
  processNames = ['RobloxStudioBeta'],
  dryRunInspect = false,
  dryRun = false,
} = {}) {
  if (dryRun) {
    return { ok: true, dryRun: true, preferredButtons, closeFallback };
  }
  return await runInputPs({
    cmd: 'dismiss_dialogs',
    preferredButtons,
    closeFallback: closeFallback !== false,
    processNames,
    dryRunInspect: Boolean(dryRunInspect),
  });
}
