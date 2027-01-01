/*:
 * @target MZ
 * @plugindesc 画面中央にメニュー（クレジット／設定／言語）を表示します。背景はぼかして暗くします。
 * @author 死神さん（Muse）
 *
 * @param languageVariableId
 * @text 言語を保存する変数番号
 * @desc 0＝日本語、1＝English をこの変数に保存します。
 * @type variable
 * @default 1
 *
 * @command OpenMenu
 * @text メニューを開く
 * @desc クレジット／設定／言語のメニューを開きます。
 *
 * @help
 * プラグインコマンド「メニューを開く」で、画面中央にメニューウィンドウを
 * 表示します。背景はぼかして暗くなります。
 * 言語で選んだ値は、指定した変数に 0（日本語）／1（English）で保存されます。
 */

(() => {
    "use strict";

    const pluginName = "Menu";
    const params = PluginManager.parameters(pluginName);
    // クレジット本文（ここを直接書き換えてください）
    const CREDIT_LINES_JA = [
        "制作・デザイン：ユーチャリス",
        "コーディング補助・翻訳：死神さん（Muse）",
        "プラグイン：トリアコンタン、ケケー、ルルの教会、ponidog",
        "音楽：「思索する海」／のる（OpenTracks）",
        "※本ゲームに含まれる音源を抽出し、",
        "ゲーム以外の目的で使用することを禁止します。",
        "制作ツール：RPGツクールMZ"
    ];
    const CREDIT_LINES_EN = [
        "Created by YouChalice",
        "Coding support / Translation: The Death (Muse)",
        "Plugins: Triacontane, kekee_wave, lulus_church, ponidog",
        'Music: "Shisaku suru Umi" by Noru (OpenTracks)',
        "Warning: Extracting the audio from this game",
        "and using it for other purposes is prohibited.",
        "Made with RPG Maker MZ"
    ];
    const LANGUAGE_VARIABLE_ID = Number(params.languageVariableId || 1);

    function isEnglish() {
        return $gameVariables.value(LANGUAGE_VARIABLE_ID) === 1;
    }

    PluginManager.registerCommand(pluginName, "OpenMenu", () => {
        SceneManager.push(Scene_Kadai2Menu);
    });

    //-------------------------------------------------------------------------
    // Window_Kadai2MenuCommand
    //-------------------------------------------------------------------------

    class Window_Kadai2MenuCommand extends Window_Command {
        makeCommandList() {
            const en = isEnglish();
            this.addCommand(en ? "Credits" : "クレジット", "credit");
            this.addCommand(en ? "Options" : "設定", "options");
            this.addCommand("Language", "language");
            this.addCommand(en ? "Close" : "閉じる", "cancel");
        }
    }

    //-------------------------------------------------------------------------
    // Window_Kadai2Credit
    //-------------------------------------------------------------------------

    class Window_Kadai2Credit extends Window_Base {
        refresh() {
            this.contents.clear();
            const lines = isEnglish() ? CREDIT_LINES_EN : CREDIT_LINES_JA;
            this.contents.fontSize = 22;
            const lineHeight = this.lineHeight() + 10;
            const topMargin = 24;
            const sideMargin = 32;
            lines.forEach((line, i) => {
                this.drawText(line, sideMargin, topMargin + i * lineHeight,
                    this.contentsWidth() - sideMargin * 2, "center");
            });
            this.resetFontSettings();
        }
    }

    //-------------------------------------------------------------------------
    // Window_Kadai2CreditClose（クレジット下の閉じるボタン）
    //-------------------------------------------------------------------------

    class Window_Kadai2CreditClose extends Window_Command {
        makeCommandList() {
            this.addCommand(isEnglish() ? "Close" : "閉じる", "close");
        }
    }

    //-------------------------------------------------------------------------
    // Window_Kadai2Language
    //-------------------------------------------------------------------------

    class Window_Kadai2Language extends Window_Command {
        makeCommandList() {
            this.addCommand("日本語", "ja");
            this.addCommand("English", "en");
        }
    }

    //-------------------------------------------------------------------------
    // Scene_Kadai2Menu
    //-------------------------------------------------------------------------

    class Scene_Kadai2Menu extends Scene_MenuBase {
        create() {
            super.create();
            this.createCommandWindow();
            this.createCreditWindow();
            this.createCreditCloseWindow();
            this.createLanguageWindow();
        }

        createBackground() {
            super.createBackground();
            // 背景を暗くする
            this._backgroundSprite.setColorTone([-80, -80, -80, 0]);
        }

        createCommandWindow() {
            const width = 320;
            const height = this.calcWindowHeight(4, true);
            const x = (Graphics.boxWidth - width) / 2;
            const y = (Graphics.boxHeight - height) / 2;
            const rect = new Rectangle(x, y, width, height);
            this._commandWindow = new Window_Kadai2MenuCommand(rect);
            this._commandWindow.setHandler("credit", this.onCredit.bind(this));
            this._commandWindow.setHandler("options", this.onOptions.bind(this));
            this._commandWindow.setHandler("language", this.onLanguage.bind(this));
            this._commandWindow.setHandler("cancel", this.popScene.bind(this));
            this.addWindow(this._commandWindow);
        }

        createCreditWindow() {
            const width = 640;
            const lineCount = Math.max(CREDIT_LINES_JA.length, CREDIT_LINES_EN.length);
            const height = this.calcWindowHeight(lineCount, false) + lineCount * 10 + 48;
            const x = (Graphics.boxWidth - width) / 2;
            const y = (Graphics.boxHeight - height) / 2;
            const rect = new Rectangle(x, y, width, height);
            this._creditWindow = new Window_Kadai2Credit(rect);
            this._creditWindow.hide();
            this._creditWindow.refresh();
            this.addWindow(this._creditWindow);
        }

        createCreditCloseWindow() {
            const width = 240;
            const height = this.calcWindowHeight(1, true);
            const x = (Graphics.boxWidth - width) / 2;
            const y = this._creditWindow.y + this._creditWindow.height + 12;
            const rect = new Rectangle(x, y, width, height);
            this._creditCloseWindow = new Window_Kadai2CreditClose(rect);
            this._creditCloseWindow.setHandler("close", this.onCreditClose.bind(this));
            this._creditCloseWindow.setHandler("cancel", this.onCreditClose.bind(this));
            this._creditCloseWindow.hide();
            this._creditCloseWindow.deactivate();
            this.addWindow(this._creditCloseWindow);
        }

        createLanguageWindow() {
            const width = 320;
            const height = this.calcWindowHeight(2, true);
            const x = (Graphics.boxWidth - width) / 2;
            const y = (Graphics.boxHeight - height) / 2;
            const rect = new Rectangle(x, y, width, height);
            this._languageWindow = new Window_Kadai2Language(rect);
            this._languageWindow.setHandler("ja", () => this.onSelectLanguage(0));
            this._languageWindow.setHandler("en", () => this.onSelectLanguage(1));
            this._languageWindow.setHandler("cancel", this.onLanguageCancel.bind(this));
            this._languageWindow.hide();
            this._languageWindow.deactivate();
            this.addWindow(this._languageWindow);
        }

        onCredit() {
            this._commandWindow.hide();
            this._commandWindow.deactivate();
            this._creditWindow.show();
            this._creditCloseWindow.show();
            this._creditCloseWindow.activate();
            this._creditCloseWindow.select(0);
        }

        onCreditClose() {
            this._creditWindow.hide();
            this._creditCloseWindow.hide();
            this._creditCloseWindow.deactivate();
            this._commandWindow.show();
            this._commandWindow.activate();
        }

        onOptions() {
            SceneManager.push(Scene_Options);
        }

        onLanguage() {
            this._commandWindow.hide();
            this._commandWindow.deactivate();
            this._languageWindow.show();
            this._languageWindow.activate();
            this._languageWindow.select(0);
        }

        onSelectLanguage(value) {
            $gameVariables.setValue(LANGUAGE_VARIABLE_ID, value);
            this._commandWindow.refresh();
            this._creditWindow.refresh();
            this._creditCloseWindow.refresh();
            this._languageWindow.refresh();
            this.onLanguageCancel();
        }

        onLanguageCancel() {
            this._languageWindow.hide();
            this._languageWindow.deactivate();
            this._commandWindow.show();
            this._commandWindow.activate();
        }

    }
})();
