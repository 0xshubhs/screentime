import Gio from 'gi://Gio';
import GLib from 'gi://GLib';

export const PATH = '/dev/zeroxshubhs/Screentime';

const IFACE = `
<node>
  <interface name="dev.zeroxshubhs.Screentime.Shell">
    <method name="GetFocused">
      <arg type="s" direction="out" name="app_id"/>
      <arg type="s" direction="out" name="title"/>
    </method>
    <method name="GetOnScreen">
      <arg type="as" direction="out" name="app_ids"/>
    </method>
    <method name="GetContentIdletime">
      <arg type="t" direction="out" name="ms"/>
    </method>
    <signal name="FocusChanged">
      <arg type="s" name="app_id"/>
      <arg type="s" name="title"/>
    </signal>
  </interface>
</node>`;

export class Service {
    constructor(source, connection = Gio.DBus.session) {
        this._source = source;
        this._dbus = Gio.DBusExportedObject.wrapJSObject(IFACE, this);
        this._dbus.export(connection, PATH);
    }

    unexport() {
        this._dbus.unexport();
    }

    GetFocused() {
        return this._source.focused();
    }

    GetOnScreen() {
        return this._source.onScreen();
    }

    GetContentIdletime() {
        return this._source.contentIdletime();
    }

    emitFocusChanged() {
        this._dbus.emit_signal('FocusChanged', new GLib.Variant('(ss)', this._source.focused()));
    }
}
