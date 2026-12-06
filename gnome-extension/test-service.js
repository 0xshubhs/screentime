import Gio from 'gi://Gio';
import GLib from 'gi://GLib';
import System from 'system';

import {Changes, NEVER} from './screentime@0xshubhs/changes.js';
import {PATH, Service} from './screentime@0xshubhs/service.js';

const bus = Gio.DBus.session;
const changes = new Changes();
let clockUs = 0;
const source = {
    focused: () => ['code.desktop', 'main.rs'],
    onScreen: () => [],
    contentIdletime: () => changes.idleMs(clockUs),
};
const service = new Service(source, bus);

function call(method) {
    return new Promise((resolve, reject) => {
        bus.call(bus.get_unique_name(), PATH, 'dev.zeroxshubhs.Screentime.Shell', method, null, null,
            Gio.DBusCallFlags.NONE, 5000, null, (conn, res) => {
                try {
                    resolve(conn.call_finish(res));
                } catch (e) {
                    reject(e);
                }
            });
    });
}

async function expect(method, signature, value) {
    const reply = await call(method);
    const got = [reply.get_type_string(), JSON.stringify(reply.deepUnpack())];
    const want = [signature, JSON.stringify(value)];
    if (got[0] !== want[0] || got[1] !== want[1])
        throw new Error(`${method}: got ${got.join(' ')}, want ${want.join(' ')}`);
    print(`ok ${method} ${got.join(' ')}`);
}

async function main() {
    await expect('GetFocused', '(ss)', ['code.desktop', 'main.rs']);
    await expect('GetOnScreen', '(as)', [[]]);
    source.onScreen = () => ['brave-browser.desktop', 'vlc.desktop'];
    await expect('GetOnScreen', '(as)', [['brave-browser.desktop', 'vlc.desktop']]);

    await expect('GetContentIdletime', '(t)', [NEVER]);
    for (let t = 0; t < 10e6; t += 500e3)
        changes.frame(t);
    clockUs = 10e6;
    await expect('GetContentIdletime', '(t)', [NEVER]);
    for (let t = 20e6; t < 22e6; t += 100e3)
        changes.frame(t);
    clockUs = 25e6;
    await expect('GetContentIdletime', '(t)', [3100]);
    changes.reset();
    await expect('GetContentIdletime', '(t)', [NEVER]);
}

const loop = new GLib.MainLoop(null, false);
let failed = false;
main().catch(e => {
    printerr(e.message);
    failed = true;
}).finally(() => loop.quit());
loop.run();
service.unexport();
System.exit(failed ? 1 : 0);
