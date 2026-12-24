/*:
 * @target MZ
 * @plugindesc Day-Night Cycle with Time-based BGM
 * @author zoe 
 *
 * @param openEditorKey
 * @text Editor Key
 * @desc The key to open/close the editor. (Default: F7)
 * @type select
 * @option F7
 * @option F8
 * @option F9
 * @option F10
 * @option debug
 * @default F7
 *
 * @param General Settings
 * @default ------------------------------
 *
 * @param dayNightCycleDuration
 * @text Cycle Duration (Seconds)
 * @parent General Settings
 * @type number
 * @min 1
 * @default 300
 *
 * @param currentDayVariableId
 * @text Day Count Variable ID
 * @parent General Settings
 * @desc The Game Variable to store the current day number in. (0 to disable).
 * @type variable
 * @default 0
 *
 * @param Audio Settings
 * @default ------------------------------
 * * @param nightBgm
 * @text Night BGM
 * @parent Audio Settings
 * @desc Format: Filename, Volume, Pitch (e.g. Theme1, 90, 100)
 * @default 
 *
 * @param dawnBgm
 * @text Dawn BGM
 * @parent Audio Settings
 * @desc Format: Filename, Volume, Pitch
 * @default 
 *
 * @param dayBgm
 * @text Day BGM
 * @parent Audio Settings
 * @desc Format: Filename, Volume, Pitch
 * @default 
 *
 * @param duskBgm
 * @text Dusk BGM
 * @parent Audio Settings
 * @desc Format: Filename, Volume, Pitch
 * @default 
 *
 * @param Clock Window Settings
 * @default ------------------------------
 *
 * @param clockX
 * @text Clock X
 * @parent Clock Window Settings
 * @type number
 * @default 20
 *
 * @param clockY
 * @text Clock Y
 * @parent Clock Window Settings
 * @type number
 * @default 20
 *
 * @param clockWidth
 * @text Clock Width
 * @parent Clock Window Settings
 * @type number
 * @default 220
 *
 * @param clockHeight
 * @text Clock Height
 * @parent Clock Window Settings
 * @type number
 * @default 110
 *
 * @param clockOpacity
 * @text Clock Opacity
 * @parent Clock Window Settings
 * @type number
 * @min 0
 * @max 255
 * @default 255
 *
 * @param dayFontSize
 * @text Day Count Font Size
 * @parent Clock Window Settings
 * @type number
 * @default 16
 *
 * @param labelFontSize
 * @text Phase Label Font Size
 * @parent Clock Window Settings
 * @type number
 * @default 18
 *
 * @param timeFontSize
 * @text Time Font Size
 * @parent Clock Window Settings
 * @type number
 * @default 28
 *
 * @param Color Settings
 * @default ------------------------------
 *
 * @param nightColor
 * @text Night Color
 * @parent Color Settings
 * @desc R, G, B, Gray
 * @default -68, -68, 0, 68
 *
 * @param dawnColor
 * @text Dawn Color
 * @parent Color Settings
 * @desc R, G, B, Gray
 * @default 30, 20, 0, 0
 *
 * @param dayColor
 * @text Day Color
 * @parent Color Settings
 * @desc R, G, B, Gray
 * @default 0, 0, 0, 0
 *
 * @param duskColor
 * @text Dusk Color
 * @parent Color Settings
 * @desc R, G, B, Gray
 * @default 68, -34, -34, 0
 *
 * @command OpenEditor
 * @text Open Editor
 * @desc Opens the visual editing interface.
 *
 * @command SetDay
 * @text Set Day Count
 * @desc Manually change the current day number.
 * @arg day
 * @type number
 * @min 1
 * @default 1
 *
 * @help DayNightCycle.js
 *
 * ============================================================================
 * HOW IT WORKS
 * ============================================================================
 * 1. TIME PASSAGE (GLOBAL):
 * Time passes on every map automatically.
 *
 * 2. CLOCK (GLOBAL):
 * The clock is now visible on EVERY map.
 *
 * 3. TINTING & BGM (MAP TAG):
 * To apply the Day/Night colored tint AND Music, add this to the Map Notes:
 * <DayNight>
 *
 * Maps WITHOUT this tag will show the clock, but the screen will remain
 * normal, and the map's default BGM will play (perfect for indoors).
 *
 * ============================================================================
 * AUDIO SETUP
 * ============================================================================
 * In the Plugin Parameters (or F7 Editor), set the BGM string.
 * Format: Filename, Volume, Pitch
 * Example: Town1, 90, 100
 * * If you leave it blank, no music will be forced for that time of day.
 *
 * ============================================================================
 * REAL-TIME STUDIO + FILE SAVE
 * ============================================================================
 * 1. Launch the game (Test Play).
 * 2. Press F7 (or your configured key).
 * 3. Adjust your colors, positions, BGM and time in real-time.
 * 4. Click the "SAVE TO PROJECT" button.
 *
 */

(() => {
    const pluginName = "DayNightCycle";
    const parameters = PluginManager.parameters(pluginName);
    
    Input.keyMapper[118] = 'F7';
    Input.keyMapper[119] = 'F8';
    
    const editorKey = parameters["openEditorKey"] || "F7";
    const dayVariableId = Number(parameters["currentDayVariableId"] || 0);

    const parseColor = (str) => str ? str.split(',').map(n => Number(n.trim())) : [0,0,0,0];
    
    // Helper to parse BGM string "Name, Vol, Pitch"
    const parseBgm = (str) => {
        if (!str || str.trim() === "") return null;
        const parts = str.split(',');
        return {
            name: parts[0].trim(),
            volume: parts[1] ? Number(parts[1]) : 90,
            pitch: parts[2] ? Number(parts[2]) : 100,
            pan: 0
        };
    };

    const ConfigIO = {
        fileName: 'DayNight.json',
        
        getFilePath: function() {
            if (!Utils.isNwjs()) return null;
            const path = require('path');
            const base = path.dirname(process.mainModule.filename);
            return path.join(base, 'data', this.fileName);
        },

        save: function(data) {
            if (!Utils.isNwjs()) {
                alert("File saving only works in Desktop/Test mode.");
                return;
            }
            const fs = require('fs');
            const filePath = this.getFilePath();
            try {
                fs.writeFileSync(filePath, JSON.stringify(data, null, 4));
                alert(`Configuration saved to:\n${filePath}`);
            } catch (e) {
                console.error(e);
                alert("Error writing the file.");
            }
        },

        load: function() {
            if (!Utils.isNwjs()) return null;
            const fs = require('fs');
            const filePath = this.getFilePath();
            if (fs.existsSync(filePath)) {
                try {
                    return JSON.parse(fs.readFileSync(filePath));
                } catch (e) {
                    return null;
                }
            }
            return null;
        }
    };

    const _Game_System_initialize = Game_System.prototype.initialize;
    Game_System.prototype.initialize = function() {
        _Game_System_initialize.call(this);
        
        const savedConfig = ConfigIO.load();
        const p = parameters;

        if (savedConfig) {
            this._dnDuration = savedConfig.duration;
            this._dnClock = savedConfig.clock;
            if (this._dnClock.daySize === undefined) this._dnClock.daySize = 16;
            this._dnColors = savedConfig.colors;
            // Load BGM, ensure structure exists if loading old config
            this._dnBgm = savedConfig.bgm || {
                NIGHT: parseBgm(p["nightBgm"]),
                DAWN:  parseBgm(p["dawnBgm"]),
                DAY:   parseBgm(p["dayBgm"]),
                DUSK:  parseBgm(p["duskBgm"])
            };
        } else {
            this._dnDuration = Number(p["dayNightCycleDuration"] || 300);
            this._dnClock = {
                x: Number(p["clockX"] || 0),
                y: Number(p["clockY"] || 0),
                w: Math.max(50, Number(p["clockWidth"] || 220)),
                h: Math.max(50, Number(p["clockHeight"] || 110)),
                opacity: Number(p["clockOpacity"] === undefined ? 255 : p["clockOpacity"]),
                daySize: Number(p["dayFontSize"] || 16),
                labelSize: Number(p["labelFontSize"] || 18),
                timeSize: Number(p["timeFontSize"] || 28),
                dirty: true
            };
            this._dnColors = {
                NIGHT: parseColor(p["nightColor"] || "-68, -68, 0, 68"),
                DAWN:  parseColor(p["dawnColor"] || "30, 20, 0, 0"),
                DAY:   parseColor(p["dayColor"] || "0, 0, 0, 0"),
                DUSK:  parseColor(p["duskColor"] || "68, -34, -34, 0")
            };
            this._dnBgm = {
                NIGHT: parseBgm(p["nightBgm"]),
                DAWN:  parseBgm(p["dawnBgm"]),
                DAY:   parseBgm(p["dayBgm"]),
                DUSK:  parseBgm(p["duskBgm"])
            };
        }
        
        this._dnTime = 0;
        this._dnDay = 1; 
        this.syncDayVariable();
    };

    Game_System.prototype.getDnProgress = function() {
        return (this._dnTime || 0) / (this._dnDuration || 300);
    };

    // Determine simple phase string for BGM Logic
    Game_System.prototype.getDnPhaseName = function() {
        const p = this.getDnProgress();
        if (p < 0.25) return 'NIGHT';
        if (p < 0.333) return 'DAWN'; // Includes transition
        if (p < 0.791) return 'DAY';
        if (p < 0.875) return 'DUSK'; // Includes transition
        return 'NIGHT';
    };

    Game_System.prototype.addDay = function(amount) {
        this._dnDay = (this._dnDay || 1) + amount;
        this.syncDayVariable();
    };

    Game_System.prototype.setDay = function(amount) {
        this._dnDay = amount;
        this.syncDayVariable();
    };

    Game_System.prototype.syncDayVariable = function() {
        if (dayVariableId > 0) {
            $gameVariables.setValue(dayVariableId, this._dnDay);
        }
    };

    const _Scene_Map_update = Scene_Map.prototype.update;
    Scene_Map.prototype.update = function() {
        _Scene_Map_update.call(this);
        this.updateDayNightCycle();
        this.checkEditorTrigger();
    };

    Scene_Map.prototype.checkEditorTrigger = function() {
        if (Input.isTriggered(editorKey) || Input.isTriggered('debug')) {
            DayNightEditor.toggle();
        }
    };

    Scene_Map.prototype.updateDayNightCycle = function() {
        const prevTime = $gameSystem._dnTime || 0;
        $gameSystem._dnTime = prevTime + (1.0 / 60.0);
        
        if ($gameSystem._dnTime >= $gameSystem._dnDuration) {
            $gameSystem._dnTime = 0;
            $gameSystem.addDay(1);
        }

        this.updateClockWindow(); 
        if (this._clockWindow) {
            this._clockWindow.visible = true; 
        }

        // Check for <DayNight> tag
        const isActive = $dataMap && $dataMap.note && $dataMap.note.toLowerCase().includes('<daynight>');

        if (isActive) {
            // 1. Update Tint
            const tint = this.calculateSmoothTint($gameSystem.getDnProgress());
            $gameScreen.startTint(tint, 1);

            // 2. Update BGM
            this.updateDayNightMusic();
        } else {
            // Reset tint if leaving active map, but DO NOT stop BGM (let Map Properties handle BGM)
            $gameScreen.startTint([0, 0, 0, 0], 1);
        }
    };

    Scene_Map.prototype.updateDayNightMusic = function() {
        const phase = $gameSystem.getDnPhaseName();
        const bgmSetting = $gameSystem._dnBgm[phase];

        // If a BGM is defined for this phase
        if (bgmSetting && bgmSetting.name) {
            // Only play if it's not already playing to prevent restarting loop
            if (!AudioManager.isCurrentBgm(bgmSetting)) {
                AudioManager.playBgm(bgmSetting);
            }
        }
    };

    Scene_Map.prototype.calculateSmoothTint = function(progress) {
        const C = $gameSystem._dnColors;
        let s, e, p; 

        if (progress < 0.25) return C.NIGHT;
        else if (progress < 0.291) { s = C.NIGHT; e = C.DAWN; p = (progress - 0.25) / 0.041; }
        else if (progress < 0.333) { s = C.DAWN; e = C.DAY;   p = (progress - 0.291) / 0.042; }
        else if (progress < 0.791) return C.DAY;
        else if (progress < 0.833) { s = C.DAY; e = C.DUSK;   p = (progress - 0.791) / 0.042; }
        else if (progress < 0.875) { s = C.DUSK; e = C.NIGHT; p = (progress - 0.833) / 0.042; }
        else return C.NIGHT;

        const mix = (i) => s[i] + (e[i] - s[i]) * p;
        return [mix(0), mix(1), mix(2), mix(3)];
    };

    Scene_Map.prototype.updateClockWindow = function() {
        const c = $gameSystem._dnClock;
        if (!this._clockWindow) {
            this._clockWindow = new Window_Clock(new Rectangle(c.x, c.y, c.w, c.h));
            this.addWindow(this._clockWindow);
            c.dirty = true;
        }

        if (c.dirty) {
            const safeW = Math.max(50, c.w);
            const safeH = Math.max(50, c.h);
            this._clockWindow.move(c.x, c.y, safeW, safeH);
            this._clockWindow.opacity = c.opacity;
            if (this._clockWindow.width !== safeW || this._clockWindow.height !== safeH) {
                this._clockWindow.createContents();
            }
            this._clockWindow.refresh(true);
            c.dirty = false;
        }
        this._clockWindow.refresh();
    };

    class Window_Clock extends Window_Base {
        initialize(rect) { super.initialize(rect); this._lastTime = ""; this._lastDay = 0; }
        refresh(force = false) {
            if (!this.contents) return;
            const sys = $gameSystem;
            const progress = sys.getDnProgress();
            const totalMin = Math.floor(progress * 1440);
            const h = Math.floor(totalMin / 60);
            const m = totalMin % 60;
            const timeStr = `${String(h).padStart(2,'0')}:${String(m).padStart(2,'0')}`;
            const currentDay = sys._dnDay || 1;

            if (this._lastTime !== timeStr || this._lastDay !== currentDay || force) {
                this.contents.clear();
                
                const pad = 4;
                const daySize = sys._dnClock.daySize || 16;
                const labelSize = sys._dnClock.labelSize;
                const timeSize = sys._dnClock.timeSize;
                let currentY = 0;

                this.contents.fontSize = daySize;
                this.changeTextColor(ColorManager.systemColor());
                this.drawText(`Day ${currentDay}`, 0, currentY, this.innerWidth, "center");
                currentY += daySize + pad;

                let label = (h>=6&&h<9)?"Morning":(h>=9&&h<18)?"Day":(h>=18&&h<21)?"Evening":"Night";
                this.contents.fontSize = labelSize;
                this.changeTextColor(ColorManager.crisisColor());
                this.drawText(label, 0, currentY, this.innerWidth, "center");
                currentY += labelSize + pad;

                this.contents.fontSize = timeSize;
                this.changeTextColor(ColorManager.normalColor());
                this.drawText(timeStr, 0, currentY, this.innerWidth, "center");
                
                this._lastTime = timeStr;
                this._lastDay = currentDay;
            }
        }
    }

    PluginManager.registerCommand(pluginName, "OpenEditor", () => { DayNightEditor.toggle(); });
    PluginManager.registerCommand(pluginName, "SetDay", args => {
        $gameSystem.setDay(Number(args.day));
    });

    const DayNightEditor = {
        elementId: 'day-night-editor-overlay',
        
        toggle: function() {
            const existing = document.getElementById(this.elementId);
            if (existing) {
                document.body.removeChild(existing);
            } else {
                this.create();
            }
        },

        create: function() {
            const div = document.createElement('div');
            div.id = this.elementId;
            div.innerHTML = this.getHTML();
            
            div.style.position = 'absolute';
            div.style.top = '10px';
            div.style.right = '10px';
            div.style.width = '300px';
            div.style.height = '90vh';
            div.style.backgroundColor = 'rgba(0, 0, 0, 0.9)';
            div.style.color = '#fff';
            div.style.padding = '15px';
            div.style.borderRadius = '8px';
            div.style.fontFamily = 'Segoe UI, sans-serif';
            div.style.fontSize = '12px';
            div.style.overflowY = 'auto';
            div.style.zIndex = '9999';
            div.style.border = '1px solid #555';
            div.style.boxShadow = '-5px 5px 20px rgba(0,0,0,0.8)';

            div.addEventListener('mousedown', e => e.stopPropagation());
            div.addEventListener('touchstart', e => e.stopPropagation());
            div.addEventListener('keydown', e => e.stopPropagation());

            document.body.appendChild(div);
            this.bindInputs(div);
        },

        bgmToString: function(bgmObj) {
            if (!bgmObj || !bgmObj.name) return "";
            return `${bgmObj.name}, ${bgmObj.volume}, ${bgmObj.pitch}`;
        },

        updateGame: function(type, key, val, idx) {
            if (!$gameSystem) return;
            
            if (type === 'time') {
                $gameSystem._dnTime = (Number(val) / 24) * $gameSystem._dnDuration;
            } else if (type === 'clock') {
                $gameSystem._dnClock[key] = Number(val);
                $gameSystem._dnClock.dirty = true;
            } else if (type === 'color') {
                $gameSystem._dnColors[key][idx] = Number(val);
            } else if (type === 'bgm') {
                // Parse the string input back into the BGM object
                $gameSystem._dnBgm[key] = parseBgm(val);
            }
        },

        saveToFile: function() {
             const data = {
                 duration: $gameSystem._dnDuration,
                 clock: $gameSystem._dnClock,
                 colors: $gameSystem._dnColors,
                 bgm: $gameSystem._dnBgm
             };
             ConfigIO.save(data);
        },

        bindInputs: function(div) {
            // Handle Sliders
            const inputs = div.querySelectorAll('input[type="range"]');
            inputs.forEach(input => {
                input.addEventListener('input', (e) => {
                    const target = e.target;
                    const type = target.dataset.type;
                    const key = target.dataset.key;
                    const idx = target.dataset.idx;
                    const span = target.nextElementSibling;
                    if (span) span.innerText = target.value;
                    this.updateGame(type, key, target.value, idx);
                });
            });

            // Handle Text Inputs (BGM)
            const textInputs = div.querySelectorAll('input[type="text"]');
            textInputs.forEach(input => {
                input.addEventListener('change', (e) => { // Use change to avoid parsing every keystroke
                    const target = e.target;
                    const type = target.dataset.type;
                    const key = target.dataset.key;
                    this.updateGame(type, key, target.value);
                });
            });

            const saveBtn = div.querySelector('#dnc-save-btn');
            saveBtn.addEventListener('click', () => {
                 this.saveToFile();
            });

            const copyBtn = div.querySelector('#dnc-copy-btn');
            copyBtn.addEventListener('click', () => {
                 const s = $gameSystem;
                 const c = s._dnClock;
                 const txt = `X=${c.x}, Y=${c.y}, W=${c.w}, H=${c.h}, Op=${c.opacity}`;
                 navigator.clipboard.writeText(txt).then(() => alert("Copied (fallback)!"));
            });
        },

        getHTML: function() {
            const s = $gameSystem;
            const c = s._dnClock;
            const l = s._dnColors;
            const b = s._dnBgm;

            const slider = (lbl, type, key, idx, min, max, val) => `
                <div style="display:flex; align-items:center; margin-bottom:5px;">
                    <label style="width:70px; color:#aaa;">${lbl}</label>
                    <input type="range" data-type="${type}" data-key="${key}" data-idx="${idx}" 
                           min="${min}" max="${max}" value="${val}" style="flex:1;">
                    <span style="width:30px; text-align:right; font-family:monospace;">${val}</span>
                </div>`;

            const colorGrp = (name, key, arr) => `
                <div style="background:#222; padding:5px; border-radius:4px; margin-bottom:10px;">
                    <div style="color:#66d9ef; font-weight:bold; margin-bottom:5px;">${name}</div>
                    ${slider('Red', 'color', key, 0, -255, 255, arr[0])}
                    ${slider('Green', 'color', key, 1, -255, 255, arr[1])}
                    ${slider('Blue', 'color', key, 2, -255, 255, arr[2])}
                    ${slider('Gray', 'color', key, 3, 0, 255, arr[3])}
                </div>`;

            const bgmInput = (lbl, key, obj) => `
                <div style="margin-bottom:8px;">
                     <label style="color:#a6e22e; font-size:11px;">${lbl} (File, Vol, Pitch)</label>
                     <input type="text" data-type="bgm" data-key="${key}" value="${this.bgmToString(obj)}" 
                     style="width:95%; background:#333; color:#fff; border:1px solid #444; padding:3px; font-family:monospace;">
                </div>`;

            return `
                <h3 style="margin-top:0; border-bottom:1px solid #555;">Day/Night Studio</h3>
                <div style="margin-bottom:15px;">
                    ${slider('Time', 'time', null, null, 0, 24, 12)}
                </div>

                <button id="dnc-save-btn" style="width:100%; padding:15px; background:#e06c75; color:white; border:none; cursor:pointer; font-weight:bold; font-size:14px; margin-bottom:20px; border-radius:5px;">
                   💾 SAVE TO PROJECT
                </button>

                <h4 style="margin:5px 0;">Audio Settings</h4>
                <div style="background:#222; padding:5px; border-radius:4px; margin-bottom:10px;">
                    ${bgmInput('Night BGM', 'NIGHT', b.NIGHT)}
                    ${bgmInput('Dawn BGM', 'DAWN', b.DAWN)}
                    ${bgmInput('Day BGM', 'DAY', b.DAY)}
                    ${bgmInput('Dusk BGM', 'DUSK', b.DUSK)}
                </div>

                <h4 style="margin:5px 0;">Clock Visuals</h4>
                <div style="background:#222; padding:5px; border-radius:4px; margin-bottom:10px;">
                    ${slider('X', 'clock', 'x', null, 0, 1280, c.x)}
                    ${slider('Y', 'clock', 'y', null, 0, 720, c.y)}
                    ${slider('Width', 'clock', 'w', null, 50, 400, c.w)}
                    ${slider('Height', 'clock', 'h', null, 50, 200, c.h)}
                    ${slider('Opacity', 'clock', 'opacity', null, 0, 255, c.opacity)}
                </div>

                <h4 style="margin:5px 0;">Colors</h4>
                ${colorGrp('Night', 'NIGHT', l.NIGHT)}
                ${colorGrp('Dawn', 'DAWN', l.DAWN)}
                ${colorGrp('Day', 'DAY', l.DAY)}
                ${colorGrp('Dusk', 'DUSK', l.DUSK)}

                <button id="dnc-copy-btn" style="width:100%; padding:5px; background:#555; color:#ccc; border:none; cursor:pointer; font-size:10px; margin-top:10px;">Copy Text (Backup)</button>
                <div style="font-size:10px; color:#666; margin-top:5px; text-align:center;">Press F7 to Close</div>
            `;
        }
    };
})();