const BUSY_FRAMES_PER_SECOND = 4;
const SECOND_US = 1_000_000;

export const NEVER = Number.MAX_SAFE_INTEGER;

export class Changes {
    constructor() {
        this.reset();
    }

    reset() {
        this._secondStart = -Infinity;
        this._frames = 0;
        this._lastBusy = null;
    }

    frame(nowUs) {
        if (nowUs - this._secondStart >= SECOND_US) {
            this._secondStart = nowUs;
            this._frames = 0;
        }
        if (++this._frames >= BUSY_FRAMES_PER_SECOND)
            this._lastBusy = nowUs;
    }

    idleMs(nowUs) {
        if (this._lastBusy === null)
            return NEVER;
        return Math.max(0, Math.floor((nowUs - this._lastBusy) / 1000));
    }
}
