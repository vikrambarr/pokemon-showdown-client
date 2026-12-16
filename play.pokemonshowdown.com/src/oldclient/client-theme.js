(function () {

	var MENU_BUTTONS = 9;

	function hues(top, bottom, saturation) {
		var buf = [];
		for (var i = 0; i < MENU_BUTTONS; i++) buf.push((top + (bottom - top) * i / (MENU_BUTTONS - 1)) + ',' + saturation + '%');
		return buf;
	}

	var BACKGROUNDS = {
		charizards: { name: "Park", row: 0, hues: hues(250, 300, 40) },
		horizon: {
			name: "Luterra", row: 1, hues: hues(290, 340, 30),
			attrib: '<a href="https://www.fusiondex.org/artists/_sadfroggy/" target="_blank" class="subtle">"Luterra" <small>background by Sadfrog! (_sadfroggy on Discord)</small></a>'
		},
		waterfall: {
			name: "POA", row: 2, hues: hues(0, 0, 0),
			attrib: '<a href="https://www.instagram.com/idol_is_propaganda" target="_blank" class="subtle">"POA Mons" <small>background by Ruoska! (ru_was_here on Discord)</small></a>'
		},
		ocean: { name: "Reshiram", row: 3, hues: hues(200, 250, 35) },
		shaymin: {
			name: "Season's Symphony", row: 4, hues: hues(0, 25, 80),
			attrib: '<a href="https://www.fusiondex.org/artists/.nottomention/" target="_blank" class="subtle">"Season\'s Symphony" <small>background by NotToMention! (.nottomention on Discord)</small></a>'
		}
	};

	var BACKDROPS = ['desert', 'galaxy', 'inside', 'kingdom', 'molten', 'mushroom', 'rainbow', 'sonic'];

	var MUSIC = [
		['alaina', "vs. Developer (Kobe)", "psy_commando", 88550, 289684],
		['alpharad', "vs. Director (Alpharad)", "Ingolme", 65519, 182787],
		['antasma', "vs. Antasma", "ShadedUmbreon", 41837, 94027],
		['ashley', "vs. Ashley", "Rainbow Hedgehog", 27317, 64822],
		['bowser', "vs. Bowser", "Mimi/Kobazco", 48456, 144457],
		['captures-commanders', "vs. Captures & Commanders", "Mimi", 53185, 125754],
		['elite-four', "vs. Elite Four", "MysteryMan", 39364, 80983],
		['gigabowser', "Giga Bowser", "Shadow Yoshi", 48197, 109278],
		['jimmy', "vs. Jimmy T.", "Mrsonic699", 43007, 107038],
		['koopa-troop', "Showtime! vs. Koopa Troop", "Mimi", 42910, 122910],
		['legendary-capture', "vs. Legendary Capture", "Toast", 55031, 109857],
		['luigi', "vs. Luigi", "MiDi-D", 29459, 94819],
		['champion', "vs. Champion", "Mimi", 89728, 255797],
		['penny', "vs. Penny", "GoateeMan", 27149, 105203],
		['star-leader', "vs. Star Leader", "Dentelle", 38270, 100392],
		['super-sonic', "vs. Super Sonic", "Shadrow", 63016, 265390]
	];

	Storage.whenPrefsLoaded(function () {
		if (Storage.prefs('bwgfx') === undefined) Storage.prefs('bwgfx', true);
		if (Storage.prefs('theme') === undefined) Storage.prefs('theme', 'dark');
	});

	Storage.bg.MENU_BUTTONS = MENU_BUTTONS;

	function credit(savedHues) {
		var match = /client-bg-(\w+)\.jpg/.exec(document.body.style.background);
		var bg = match && BACKGROUNDS[match[1]];
		if (!bg) return false;
		if (!savedHues) Storage.bg.loadHues(bg.hues);
		$('.bgcredit').html(bg.attrib ? '<small style="display:block;padding-bottom:4px">' + bg.attrib + '</small>' : '');
		return true;
	}

	var load = Storage.bg.load;
	Storage.bg.load = function (bgUrl, bgid, savedHues) {
		var ids = Object.keys(BACKGROUNDS);
		var random = !bgid && location.host === Config.routes.client && ids[Math.floor(Math.random() * ids.length)];
		var loaded = random ? load.call(this, Dex.resourcePrefix + 'fx/client-bg-' + random + '.jpg', random, savedHues) : load.apply(this, arguments);
		if (random) this.id = '';
		return credit(savedHues) || loaded;
	};
	if (Storage.bg.id) {
		var saved = [];
		try {
			saved = (localStorage.getItem('showdown_bg') || '').split('\n');
		} catch (e) {}
		credit(saved.length >= 7);
	} else {
		Storage.bg.load();
	}

	window.App.prototype.updateTitle = function (room) {
		document.title = room.title ? room.title + " - Pokéathlon!" : "Pokéathlon!";
	};

	var initialize = CustomBackgroundPopup.prototype.initialize;
	CustomBackgroundPopup.prototype.initialize = function () {
		initialize.apply(this, arguments);
		var buf = '';
		for (var id in BACKGROUNDS) {
			this.$('button[value=' + id + ']').remove();
			buf += '<button name="setBg" value="' + id + '" class="option' + (Storage.bg.id === id ? ' cur' : '') + '"><span class="bg" style="background-position:0 -' + (90 * BACKGROUNDS[id].row) + 'px"></span>' + BACKGROUNDS[id].name + '</button>';
		}
		this.$('.bglist').eq(1).prepend(buf);
	};

	var REJUVENATION_BACKDROPS = ['blacksteepindoor', 'blacksteepoutdoor', 'concert4', 'goldforests', 'time'];

	function isMariomon(scene) {
		var view = scene.battle.dex.dexView;
		return !!view && /mariomon/.test(view.mod);
	}

	var updateGen = window.BattleScene.prototype.updateGen;
	window.BattleScene.prototype.updateGen = function () {
		updateGen.apply(this, arguments);
		var bg = this.backdropImage;
		if (isMariomon(this)) {
			bg = 'fx/backdrops/bg-' + BACKDROPS[this.numericId % BACKDROPS.length] + '.png';
		} else if (this.battle.dex.dexView && /rejuvenation/.test(this.battle.dex.dexView.mod)) {
			bg = 'fx/backdrops/bg-' + REJUVENATION_BACKDROPS[this.numericId % REJUVENATION_BACKDROPS.length] + '.png';
		} else if (bg.indexOf('sprites/gen6bgs/') === 0) {
			bg = 'fx/' + BattleBackdropsFive[this.numericId % BattleBackdropsFive.length];
		}
		if (bg === this.backdropImage) return;
		this.backdropImage = bg;
		if (this.$bg) this.$bg.css('background-image', 'url(' + Dex.resourcePrefix + bg + ')');
	};

	var rollBgm = window.BattleScene.prototype.rollBgm;
	window.BattleScene.prototype.rollBgm = function () {
		if (!isMariomon(this)) return rollBgm.apply(this, arguments);
		var index = this.numericId % MUSIC.length;
		if (this.bgmNum === 100 + index) return;
		var track = MUSIC[index];
		this.bgmNum = 100 + index;
		this.bgm = BattleSound.loadBgm('fx/music/vs-' + track[0] + '.mp3', track[3], track[4], this.bgm);
		this.message('♫ <i>' + BattleLog.escapeHTML(track[1]) + '</i> - <b>' + track[2] + '</b> ♫');
		this.updateBgm();
	};

	var runMajor = Battle.prototype.runMajor;
	Battle.prototype.runMajor = function (args) {
		runMajor.apply(this, arguments);
		if (args[0] !== 'dex' || !this.dex.dexView) return;
		this.scene.updateGen();
		if (this.scene.bgm) this.scene.rollBgm();
	};

	var getStatbarHTML = window.PokemonSprite.prototype.getStatbarHTML;
	window.PokemonSprite.prototype.getStatbarHTML = function (pokemon) {
		var buf = getStatbarHTML.apply(this, arguments);
		if (!/, fusion: /.test(pokemon.details)) return buf;
		return buf.replace('</strong>', ' <img src="' + Dex.fxPrefix + 'fused.png" alt="Fused" style="vertical-align:text-bottom;" height="16" width="16" /></strong>');
	};
})();
