/*:
 * @target MZ
 * @plugindesc 画面上部に場所名を表示します。ぼやけた状態からピントが合うアニメーション付き。
 * @author 死神さん（Muse）
 *
 * @param windowWidth
 * @text ウィンドウ幅
 * @type number
 * @default 480
 *
 * @param windowHeight
 * @text ウィンドウ高さ
 * @type number
 * @default 72
 *
 * @param windowY
 * @text ウィンドウY座標
 * @type number
 * @default 8
 *
 * @param fontSize
 * @text フォントサイズ
 * @type number
 * @default 28
 *
 * @param animFrames
 * @text アニメーション時間（フレーム）
 * @type number
 * @default 45
 *
 * @command SetPlaceName
 * @text 場所名を表示
 * @desc 場所名をアニメーションで切り替えます。
 *
 * @arg name
 * @text 場所名
 * @type string
 * @default
 *
 * @arg mode
 * @text 表示モード
 * @desc 0＝通常（ぼやけ→ピント）、1＝特殊（表示がおかしくなる）
 * @type number
 * @default 0
 *
 * @command ClearPlaceName
 * @text 場所名を消す
 * @desc 場所名表示を消します。
 *
 * @help
 * イベントのプラグインコマンド「場所名を表示」で場所名を渡すと、
 * 画面上部中央のウィンドウに、ぼやけた状態からピントが合う
 * アニメーションで表示されます。枠は img/system/Window.png を使います。
 *
 * 表示モードを1にすると、文字が震えたりずれたりする特殊表示になります
 * （最果て用）。
 */

(() => {
    "use strict";

    const pluginName = "PlaceNameDisplay";
    const params = PluginManager.parameters(pluginName);
    const WINDOW_WIDTH = Number(params.windowWidth || 480);
    const WINDOW_HEIGHT = Number(params.windowHeight || 72);
    const WINDOW_Y = Number(params.windowY || 8);
    const FONT_SIZE = Number(params.fontSize || 28);
    const ANIM_FRAMES = Number(params.animFrames || 45);

    const state = {
        currentName: "",
        currentMode: 0,
        pendingName: null,
        pendingMode: 0,
        phase: "idle", // idle / fadeOut / fadeIn
        frame: 0
    };

    function setPlaceName(name, mode) {
        state.pendingName = name;
        state.pendingMode = mode;
        state.phase = state.currentName ? "fadeOut" : "fadeIn";
        state.frame = 0;
        if (state.phase === "fadeIn") {
            state.currentName = state.pendingName;
            state.currentMode = state.pendingMode;
            state.pendingName = null;
        }
    }

    function clearPlaceName() {
        state.pendingName = "";
        state.pendingMode = 0;
        state.phase = "fadeOut";
        state.frame = 0;
    }

    PluginManager.registerCommand(pluginName, "SetPlaceName", args => {
        setPlaceName(String(args.name || ""), Number(args.mode || 0));
    });

    PluginManager.registerCommand(pluginName, "ClearPlaceName", () => {
        clearPlaceName();
    });

    class Window_PlaceName extends Window_Base {
        initialize(rect) {
            super.initialize(rect);
            this.opacity = 255;
            this._lastDrawnKey = "";
        }

        update() {
            super.update();
            this.updateAnimation();
            this.refreshIfNeeded();
        }

        updateAnimation() {
            if (state.phase === "idle") return;
            state.frame++;
            if (state.frame >= ANIM_FRAMES) {
                if (state.phase === "fadeOut") {
                    state.currentName = state.pendingName || "";
                    state.currentMode = state.pendingMode;
                    state.pendingName = null;
                    state.phase = state.currentName ? "fadeIn" : "idle";
                    state.frame = 0;
                } else {
                    state.phase = "idle";
                    state.frame = 0;
                }
            }
        }

        // 0（ぼやけ最大）〜1（ピントが合った）の進行度
        focusRate() {
            if (state.phase === "fadeIn") {
                return state.frame / ANIM_FRAMES;
            }
            if (state.phase === "fadeOut") {
                return 1 - state.frame / ANIM_FRAMES;
            }
            return 1;
        }

        refreshIfNeeded() {
            const glitchTick = state.currentMode === 1 ? Math.floor(Graphics.frameCount / 3) : 0;
            const key = [
                state.currentName,
                state.currentMode,
                state.phase,
                Math.round(this.focusRate() * 20),
                glitchTick
            ].join("|");
            if (key !== this._lastDrawnKey) {
                this._lastDrawnKey = key;
                this.refresh();
            }
        }

        refresh() {
            this.contents.clear();
            const name = state.currentName;
            this.visible = !!name;
            if (!name) return;

            const rate = this.focusRate();
            const blur = (1 - rate) * 8;
            const alpha = 0.25 + rate * 0.75;

            this.contents.fontSize = FONT_SIZE;
            const textWidth = this.textWidth(name);
            let x = (this.contentsWidth() - textWidth) / 2;
            let y = (this.contentsHeight() - FONT_SIZE) / 2;
            let drawName = name;

            if (state.currentMode === 1) {
                // 特殊表示：震え・ずれ・文字の崩れ
                x += Math.random() * 6 - 3;
                y += Math.random() * 4 - 2;
                if (Math.random() < 0.3) {
                    const chars = name.split("");
                    const i = Math.floor(Math.random() * chars.length);
                    chars[i] = "　";
                    drawName = chars.join("");
                }
            }

            const ctx = this.contents.context;
            ctx.save();
            ctx.filter = blur > 0.1 ? `blur(${blur.toFixed(1)}px)` : "none";
            ctx.globalAlpha = alpha;
            this.drawText(drawName, x, y, textWidth + 8, "left");
            ctx.restore();
        }
    }

    const _Scene_Map_createAllWindows = Scene_Map.prototype.createAllWindows;
    Scene_Map.prototype.createAllWindows = function() {
        _Scene_Map_createAllWindows.call(this);
        const x = (Graphics.boxWidth - WINDOW_WIDTH) / 2;
        const rect = new Rectangle(x, WINDOW_Y, WINDOW_WIDTH, WINDOW_HEIGHT);
        this._placeNameWindow = new Window_PlaceName(rect);
        this.addWindow(this._placeNameWindow);
    };
})();
