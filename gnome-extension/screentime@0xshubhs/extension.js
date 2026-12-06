// Exposes the focused window's app over D-Bus so screentimed can track it on Wayland,
// where ordinary clients cannot query focus.
import Meta from 'gi://Meta';
import Shell from 'gi://Shell';
import {Extension} from 'resource:///org/gnome/shell/extensions/extension.js';

import {Service} from './service.js';

export default class ScreentimeExtension extends Extension {
    enable() {
        this._tracker = Shell.WindowTracker.get_default();
        this._service = new Service({focused: () => this._focused(), onScreen: () => this._onScreen()});
        this._focusId = global.display.connect('notify::focus-window', () => this._service.emitFocusChanged());
    }

    disable() {
        global.display.disconnect(this._focusId);
        this._service.unexport();
        this._service = null;
        this._tracker = null;
    }

    // The top window on each display other than the one holding focus: what the user sees
    // there while working on the focused display.
    _onScreen() {
        const focus = global.display.focus_window;
        const focusMonitor = focus ? focus.get_monitor() : -1;
        const workspace = global.workspace_manager.get_active_workspace();
        const windows = global.display.sort_windows_by_stacking(
            global.get_window_actors().map(a => a.meta_window)).reverse();
        const top = new Map();
        for (const win of windows) {
            const monitor = win.get_monitor();
            if (monitor < 0 || monitor === focusMonitor || top.has(monitor))
                continue;
            if (win.minimized || !win.showing_on_its_workspace() ||
                !(win.is_on_all_workspaces() || win.get_workspace() === workspace))
                continue;
            const type = win.get_window_type();
            if (type !== Meta.WindowType.NORMAL && type !== Meta.WindowType.DIALOG)
                continue;
            top.set(monitor, this._appId(win));
        }
        return [...new Set(top.values())].filter(id => id);
    }

    _focused() {
        const win = global.display.focus_window;
        // The desktop (icons on the wallpaper) is not an app someone is using.
        if (!win || win.get_window_type() === Meta.WindowType.DESKTOP)
            return ['', ''];
        return [this._appId(win), win.get_title() ?? ''];
    }

    _appId(win) {
        const app = this._tracker.get_window_app(win);
        // Windows with no matching .desktop file get synthetic "window:N" ids; report
        // their WM class instead so they stay stable across restarts.
        return app && !app.is_window_backed()
            ? app.get_id()
            : win.get_wm_class() ? `wm:${win.get_wm_class()}` : '';
    }
}
