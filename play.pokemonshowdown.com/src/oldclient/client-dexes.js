(function ($) {

	var TIERS = [
		'AG', '(AG)', 'Uber', '(Uber)', 'OU', '(OU)', 'UUBL', 'UU', 'RUBL', 'RU', 'NUBL', 'NU', '(NU)', 'PUBL', 'PU', '(PU)', 'ZUBL', 'ZU',
		'DUber', '(DUber)', 'DOU', 'DBL', '(DOU)', 'DUU', '(DUU)', 'Mythical', 'Restricted Legendary', 'Regular', 'New', 'NFE', 'LC', 'CAP', 'CAP NFE', 'CAP LC', 'Unreleased', 'Illegal'
	];
	var DOUBLES_TIERS = ['DUber', '(DUber)', 'DOU', 'DBL', '(DOU)', 'DUU', '(DUU)', 'NFE', 'LC', 'Unreleased', 'Illegal'];
	var NATDEX_MODS = ['gen9insurgencenatdex', 'gen9uraniumnatdex', 'gen9infinitynatdex', 'gen9ifnatdex', 'gen9chaos', 'gen9chaosmayhem'];
	var EFFECT_KINDS = { Moves: 'move', Abilities: 'ability', Items: 'item', Conditions: 'condition', TypeChart: 'type' };
	var ENTRY_TABLES = { pokemon: 'Pokedex', move: 'Moves', ability: 'Abilities', item: 'Items', condition: 'Conditions' };
	var SEARCH_TABLES = { move: 'Moves', ability: 'Abilities', item: 'Items' };
	var GETTERS = { Pokedex: 'species', Moves: 'moves', Abilities: 'abilities', Items: 'items' };
	var NONSTANDARD = [['Past', "Past"], ['Unobtainable', "Unobtainable"], ['Future', "Future"], ['Gmax', "Gigantamax"], ['Legends', "Legends"], ['LGPE', "Let's Go"], ['CAP', "CAP"], ['Custom', "Showdown-only"]];
	var NONSTANDARD_ORDER = NONSTANDARD.map(function (entry) { return entry[0]; });
	var TIER_FIELDS = { singles: 'tier', lc: 'tier', natdex: 'natDexTier', doubles: 'doublesTier' };
	var VIEW_COLUMNS = { singles: 'singles', lc: 'singles', natdex: 'natdex', doubles: 'doubles', vgc: 'doubles' };

	var FORMAT_TIERS = ['Random Battle', 'Randbat', 'OU', 'Ubers', 'UU', 'RU', 'NU', 'PU', 'AG', 'LC', 'VGC'];
	var FORMAT_GROUPS = [/Doubles|VGC/, /Free-for-all|FFA|Multi/i, /Draft/, /Custom Game|\bCG$/];
	var FORMAT_VARIANTS = [/Doubles|VGC/, /Free-for-all|FFA/i, /Multi/];

	var MAX_RECENT_FORMATS = 5;
	var MAX_POPULAR_FORMATS = 10;
	var CARD_ICON_TIME = 120;
	var FORMAT_LINE_LENGTH = 25;
	var FORMAT_COLUMNS = 4;

	var unpackLine = Storage.unpackLine;
	Storage.unpackLine = function (line) {
		var team = unpackLine.apply(this, arguments);
		var format = team && /^(?:\d+\[)?([a-z0-9]*?)(?:-box)?\]/.exec(line);
		if (format) team.format = (Config.formatAliases || {})[format[1]] || format[1];
		return team;
	};
	Storage.loadTeams();

	var DexViews = window.DexViews;
	var requests = {};
	var preloaded = {};
	DexViews.list = [];
	DexViews.known = {};
	DexViews.formats = {};
	DexViews.entries = {};
	DexViews.formatDetails = {};

	function request(cmd, target) {
		var key = cmd + ' ' + target;
		if (requests[key]) return requests[key].promise;
		var entry = requests[key] = { tries: 0 };
		entry.promise = new Promise(function (resolve, reject) {
			entry.resolve = resolve;
			entry.reject = reject;
		});
		var send = function () {
			entry.tries++;
			app.send('/crq ' + key);
			entry.timer = setTimeout(function () {
				if (entry.tries < 3) return send();
				delete requests[key];
				entry.reject(new Error("The server did not respond."));
			}, 10000);
		};
		send();
		return entry.promise;
	}

	function answer(cmd, data) {
		var key = data && cmd + ' ' + data.query;
		var entry = key && requests[key];
		if (!entry) return;
		clearTimeout(entry.timer);
		delete requests[key];
		if (data.error || data.missing) {
			entry.reject(new Error(data.error || "That does not exist."));
		} else {
			entry.resolve(data);
		}
	}

	var missingEntries = {};

	function toSet(ids) {
		var set = {};
		for (var i = 0; i < ids.length; i++) set[ids[i]] = 1;
		return set;
	}

	function loadEntries(dexid) {
		if (DexViews.entries[dexid] || !dexid || missingEntries[dexid]) return;
		var ready = preloaded[dexid];
		var current = DexViews.list.filter(function (other) { return other.id === dexid; })[0];
		delete preloaded[dexid];
		(ready && current && ready.hash === current.hash ? Promise.resolve(ready.entries) : request('dexentries', dexid)).then(function (data) {
			var entries = { custom: data.custom, modified: data.modified, names: data.names, choices: data.choices, species: data.Pokedex, available: toSet(data.available || []), needed: toSet(data.needed || []), own: data.own, originals: data.originals || {}, conditions: data.conditions || {}, types: data.types || {}, copies: data.copies || {} };
			$.each(['Moves', 'Abilities', 'Items', 'Conditions'], function (i, table) {
				var ids = entries[table] = {};
				for (var j = 0; j < data[table].length; j++) ids[data[table][j]] = 1;
			});
			DexViews.entries[dexid] = entries;
			var summary = DexViews.list.filter(function (other) { return other.id === dexid; })[0];
			var view = summary && DexViews.views[summary.hash];
			if (view && view.dexid) DexViews.entries[view.dexid] = entries;
			$.each(dexRooms(), function (j, room) {
				if (room.dexid !== dexid && !(room.dexView && room.dexView.dexid === dexid)) return;
				var typedSearch = room.dexSearch && room.dexSearch.engine.typedSearch;
				if (typedSearch) room.dexSearch.setType(typedSearch.searchType, 'gen' + room.dexView.gen);
				if (room.dexSelect) room.dexSelect.render();
				if (room.dexFormatSearch && room.dexFormatKind) room.showDexFormatList(room.dexFormatKind);
				if (room.dexSpecies) room.updateDexLearnsetCount(true);
				if (room.dexSummary && room.dexSummary.counts[room.dexTab] && room.dexSummary.counts[room.dexTab].table === 'TypeChart') room.showDexTab(room.dexTab);
				if (room.dexEffect && room.dexEffectData && room.$('.dexmonpage :focus').length) room.markDexEdits();
				else if (room.dexEffect && room.dexEffectData) room.renderDexEffect();
			});
		}, function () {
			missingEntries[dexid] = true;
		});
	}

	DexViews.loadEntries = loadEntries;

	DexViews.request = request;

	DexViews.query = function (dexid) {
		return request('dex', dexid);
	};

	function inList(dexid) {
		return DexViews.list.some(function (summary) { return summary.id === dexid; });
	}

	DexViews.know = function (summary) {
		if (inList(summary.id) && !DexViews.known[summary.id]) return;
		DexViews.known[summary.id] = summary;
		app.trigger('response:dexes', DexViews.list.filter(function (other) { return other.id !== summary.id; }));
	};

	var triedFormats = {};
	var ladderQueue = {};
	var loadingFormat = null;

	function needFormat(format) {
		var formatid = toID(format);
		if (!formatid || triedFormats[formatid] || /^gen\d/.test(formatid) || window.BattleFormats && BattleFormats[formatid]) return;
		triedFormats[formatid] = 1;
		return request('dexformat', formatid).then(function (details) {
			if (inList(details.dexid)) return;
			return DexViews.query(details.dexid).then(DexViews.know, function () {});
		}, function () {});
	}

	function needTeamFormats() {
		if (!window.BattleFormats || !DexViews.list.length) return;
		$.each(Storage.teams || [], function (i, team) { needFormat(team.format); });
	}

	function needStarredFormats() {
		if (!window.BattleFormats || !DexViews.list.length) return;
		$.each(Storage.prefs('starredformats') || {}, needFormat);
		$.each(Storage.prefs('recentformats') || [], function (i, format) { needFormat(format); });
	}

	function playFormat(format) {
		var formatid = toID((format || '').split('@@@')[0]);
		if (!formatid) return;
		var recent = (Storage.prefs('recentformats') || []).filter(function (other) { return other !== formatid; });
		recent.unshift(formatid);
		Storage.prefs('recentformats', recent.slice(0, MAX_RECENT_FORMATS));
	}

	function needHome() {
		if (DexViews.home && Date.now() - DexViews.home.time < 60000) return $.Deferred().resolve(DexViews.home).promise();
		return request('dexhome', '').then(function (data) {
			data.time = Date.now();
			DexViews.home = data;
			return data;
		});
	}

	function withDex(dexid, callback) {
		if (!dexid || /^gen\d$/.test(dexid) || inList(dexid)) return callback();
		DexViews.query(dexid).then(function (summary) {
			DexViews.know(summary);
			callback();
		}, function () {});
	}

	function ladderFormat(formatid) {
		var menu = app.rooms[''];
		menu.curTeamIndex = -1;
		menu.$('.mainmenu button[name=format]').val(formatid);
		menu.updateFormats();
		app.focusRoom('');
	}

	function challengeFormat(formatid) {
		if (app.isDisconnected) {
			app.addPopupMessage("You are offline.");
			return;
		}
		app.addPopupPrompt("Username", "Challenge", function (target) {
			if (!toID(target)) return;
			var menu = app.rooms[''];
			menu.curTeamIndex = -1;
			app.focusRoom('');
			menu.challenge(target);
			var $format = menu.$('.pm-window-' + toID(target) + ' button[name=format]:not(.preselected)').val(formatid);
			var format = window.BattleFormats[formatid] || {};
			$.each({ bestof: 'bestOfDefault', terapreview: 'teraPreviewDefault', itemclause: 'itemClauseDefault' }, function (name, flag) {
				$format.closest('form').find('input[name=' + name + ']').prop('checked', false).closest('p').toggleClass('hidden', !format[flag]);
			});
			menu.updateFormats();
		});
	}

	function buildFormat(formatid) {
		app.joinRoom('teambuilder');
		var teambuilder = app.rooms.teambuilder;
		while (teambuilder.curTeam || teambuilder.exportMode) teambuilder.back();
		teambuilder.curFolder = formatid;
		teambuilder.update();
	}

	function lastMatch(patterns, name) {
		for (var i = patterns.length - 1; i >= 0; i--) {
			if (patterns[i].test(name)) return i;
		}
		return -1;
	}

	function formatOrder(data) {
		var name = data.name.replace(/^\[[^\]]*\] /, '');
		var group = lastMatch(FORMAT_GROUPS, name) + 1;
		if (!group && !FORMAT_TIERS.includes(name)) group = 0.5;
		var tier = lastMatch(FORMAT_TIERS.map(function (word) { return new RegExp('\\b' + word + '\\b'); }), name);
		return [group, lastMatch(FORMAT_VARIANTS, name), group === 0.5 ? -1 : tier, name];
	}

	function compareFormats(a, b) {
		var orderA = formatOrder(a);
		var orderB = formatOrder(b);
		for (var i = 0; i < orderA.length; i++) {
			if (orderA[i] !== orderB[i]) return orderA[i] < orderB[i] ? -1 : 1;
		}
		return 0;
	}

	function addFormats() {
		if (!window.BattleFormats || !DexViews.list.length) return;
		var column = 0;
		for (var id in BattleFormats) {
			if (!BattleFormats[id].dexid) column = Math.max(column, BattleFormats[id].column || 0);
		}
		var dexes = DexViews.list.filter(function (summary) { return !/^gen/.test(summary.id); });
		var total = 0;
		var before = 0;
		$.each(dexes, function (i, summary) { total += summary.formats.length; });
		if (!column) app.supports['formatColumns'] = true;
		DexViews.formats = {};
		for (var i = 0; i < dexes.length; i++) {
			var summary = dexes[i];
			var dexColumn = column ? column + 1 : 1 + Math.floor(before * FORMAT_COLUMNS / total);
			before += summary.formats.length;
			summary.gen = DexViews.genOf(summary.mod);
			summary.formats.sort(compareFormats);
			for (var j = 0; j < summary.formats.length; j++) {
				var data = summary.formats[j];
				var view = DexViews.views[summary.hash];
				var format = new window.BattleFormat(data.name, {
					name: data.name, section: summary.name, column: dexColumn, team: data.team || null,
					searchShow: !!data.ladder, challengeShow: true, tournamentShow: true, rated: !!data.ladder,
					bestOfDefault: !!data.bestOfDefault, teraPreviewDefault: !!data.teraPreviewDefault, itemClauseDefault: !!data.itemClauseDefault,
					isTeambuilderFormat: data.name.slice(-11) !== 'Custom Game', teambuilderFormat: '',
					gen: summary.gen, mod: view ? view.modid : 'gen' + summary.gen, dexid: summary.id,
					isChampions: /^champions/.test(data.mod) && !data.evs, teambuilderLevel: /^champions/.test(data.mod) && !data.evs ? 50 : null
				});
				format.id = data.id;
				if (Dex.formats.cache[data.id]) {
					BattleFormats[data.id] = Object.assign(Dex.formats.cache[data.id], format);
				} else {
					BattleFormats[data.id] = Dex.formats.cache[data.id] = format;
				}
				Dex.formats.cache[toID(data.name)] = BattleFormats[data.id];
				DexViews.formats[data.id] = summary;
			}
		}
		if (!Config.formatList || !Config.formatList.length || DexViews.tools) return;
		var formats = BattleFormats;
		var missing = [];
		window.BattleFormats = {};
		$.each(Config.formatList, function (i, row) {
			if (!formats[row.format]) return void (triedFormats[row.format] || missing.push(row.format));
			if (BattleFormats[row.format]) return;
			BattleFormats[row.format] = Object.assign(formats[row.format], {
				name: row.name, section: row.section, column: row.column, open: row.open,
				searchShow: formats[row.format].searchShow && row.ladder, rated: formats[row.format].rated && row.ladder
			});
		});
		if (missing.length && !loadingFormat) {
			var loaded = function () {
				loadingFormat = null;
				addFormats();
			};
			loadingFormat = needFormat(missing[0]);
			if (loadingFormat) loadingFormat.then(loaded, loaded);
		}
		app.supports['formatColumns'] = true;
	}

	function formatDex(format) {
		return DexViews.formats[toID(format)] || null;
	}

	function viewFormat(summary, format) {
		var suffix = format.startsWith(summary.id) ? format.slice(summary.id.length) : 'ou';
		var champions = Dex.formats.get(format).isChampions && !suffix.includes('champions');
		return 'gen' + DexViews.genOf(summary.mod) + (champions ? 'champions' : '') + suffix;
	}

	function loadedDex(summary) {
		var view = DexViews.views[summary.hash];
		if (!view) return null;
		for (var id in DexViews.formats) {
			if (DexViews.formats[id] === summary) BattleFormats[id].mod = view.modid;
		}
		return view.dex;
	}

	function loadFormatDetails(room, formatid) {
		if (DexViews.formatDetails[formatid]) return;
		request('dexformat', formatid).then(function (details) {
			var legal = {};
			for (var i = 0; i < details.legal.pokemon.length; i++) legal[details.legal.pokemon[i]] = 1;
			DexViews.formatDetails[formatid] = {
				rules: details.rules, gameType: details.gameType, mod: details.mod, tiers: details.tiers,
				tierview: details.tierview, tiercolumns: details.tiercolumns, legal: legal
			};
			if (!room.curTeam || room.curTeam.format !== formatid) return;
			room.update();
			if (room.curSet && room.curChartType) room.updateChart(true);
		}, function () {});
	}

	function useTeamTables(room) {
		var team = room.curTeam;
		var loading = team && DexViews.loadTables(team.format);
		if (!loading) return;
		loading.then(function () {
			if (room.curTeam !== team) return;
			var summary = formatDex(team.format);
			changeFormat.call(room, team.format);
			team.dex = summary && loadedDex(summary) || team.dex;
			if (room.curSet && room.curChartType) room.updateChart(true);
		});
	}

	function useTeamDex(room) {
		var team = room.curTeam;
		var summary = team && formatDex(team.format);
		useTeamTables(room);
		if (!summary) return;
		loadFormatDetails(room, team.format);
		var dex = loadedDex(summary);
		if (dex) {
			team.dex = dex;
			return;
		}
		DexViews.load(summary).then(function () {
			if (room.curTeam !== team) return;
			team.dex = loadedDex(summary);
			room.update();
			useTeamTables(room);
		});
	}

	var getGen = TeambuilderRoom.prototype.getGen;
	var edit = TeambuilderRoom.prototype.edit;
	var focus = TeambuilderRoom.prototype.focus;
	var changeFormat = TeambuilderRoom.prototype.changeFormat;
	var validate = TeambuilderRoom.prototype.validate;
	var update = TeambuilderRoom.prototype.update;
	var updateFolderList = TeambuilderRoom.prototype.updateFolderList;
	_.extend(TeambuilderRoom.prototype, {
		getGen: function (format) {
			var summary = formatDex(format);
			return summary ? summary.gen : getGen.apply(this, arguments);
		},
		edit: function (i) {
			if (i && i.currentTarget) i = $(i.currentTarget).data('value');
			var team = Storage.teams[+i];
			var summary = team && formatDex(team.format);
			var unloaded = summary && !loadedDex(summary) && !DexViews.failed[summary.hash];
			var tables = DexViews.loadTables(team ? team.format : 'gen9');
			if (unloaded || tables) {
				var self = this;
				this.$el.html('<div class="pad"><p><em>Loading' + (summary ? ' ' + BattleLog.escapeHTML(summary.name) : '') + '...</em></p></div>');
				var done = function () { edit.call(self, i); useTeamDex(self); };
				Promise.all([unloaded && DexViews.load(summary), tables]).then(done, done);
				return;
			}
			edit.call(this, i);
			useTeamDex(this);
		},
		focus: function () {
			focus.apply(this, arguments);
			useTeamDex(this);
		},
		changeFormat: function (format) {
			changeFormat.apply(this, arguments);
			useTeamDex(this);
		},
		validate: function () {
			var format = this.curTeam && this.curTeam.format;
			var summary = format && formatDex(format);
			var loading = summary && summary.hosted && this.curSetList.length && DexViews.loadWorker();
			if (!loading) return validate.apply(this, arguments);
			var team = Storage.getPackedTeam(this.curTeam);
			loading.then(function () {
				return window.DexWorker.validate(format, summary.hosted, team);
			}).then(function (problems) {
				app.addPopupMessage(problems.length ? "Your team was rejected for the following reasons:\n\n- " + problems.join("\n- ") :
					"Your team is valid for " + Dex.formats.get(format).name + ".");
			}, function () {
				app.addPopupMessage("Your team could not be checked because this dex's code did not run.");
			});
		},
		updateFolderList: function () {
			var curFolder = this.curFolder;
			var curFolderKeep = this.curFolderKeep;
			if (formatDex(curFolder)) this.curFolder = 'genX' + curFolder;
			if (formatDex(curFolderKeep)) this.curFolderKeep = 'genX' + curFolderKeep;
			try {
				updateFolderList.apply(this, arguments);
			} finally {
				this.curFolder = curFolder;
				this.curFolderKeep = curFolderKeep;
			}
			var $header = this.$('.folderpane h3').filter(function () { return $(this).text() === '???'; }).closest('.folder');
			var folders = $header.nextUntil('.foldersep').filter(function () {
				if (!$(this).find('.selectFolder').attr('data-value').startsWith('genXgenX')) return true;
				$(this).remove();
				return false;
			}).get().map(function (el) {
				var $select = $(el).find('.selectFolder');
				var format = $select.attr('data-value').slice(4);
				var summary = formatDex(format);
				$select.attr('data-value', format);
				if (summary) $select.contents().last().replaceWith(BattleLog.escapeHTML(format.slice(summary.id.length)));
				return { el: el, dex: summary ? summary.name : '???', format: format };
			}).sort(function (a, b) {
				return (a.dex === '???') - (b.dex === '???') || a.dex.localeCompare(b.dex) || a.format.localeCompare(b.format);
			});
			var $last = $header;
			var dex = null;
			for (var i = 0; i < folders.length; i++) {
				if (folders[i].dex !== dex) {
					dex = folders[i].dex;
					$last = $('<div class="folder"><h3></h3></div>').find('h3').text(dex).end().insertAfter($last);
				}
				$last = $(folders[i].el).insertAfter($last);
			}
			$header.remove();
		},
		update: function () {
			update.apply(this, arguments);
			needTeamFormats();
			if (this.curTeam || !Storage.teams) return;
			var self = this;
			var waiting = [];
			for (var i = 0; i < Storage.teams.length; i++) {
				var summary = formatDex(Storage.teams[i].format);
				if (!summary || DexViews.views[summary.hash] || DexViews.loading[summary.hash] || DexViews.failed[summary.hash]) continue;
				waiting.push(DexViews.load(summary));
			}
			if (waiting.length) {
				Promise.all(waiting).then(function () {
					if (!self.curTeam) self.update();
				}, function () {});
			}
		}
	});

	$(function () {
		DexViews.listening = true;
		$(document).on('click', '.ps-popup', function (e) {
			if ($(e.target).is('select.dexsearch')) return;
			var index = app.popups.map(function (popup) { return popup.el; }).indexOf(e.currentTarget);
			if (index < 0) return;
			while (app.popups.length > index + 1) app.closePopup();
		});
		app.on('response:dexes', function (list) {
			if (!list) return;
			var previous = {};
			$.each(DexViews.list, function (i, summary) { previous[summary.id] = summary; });
			DexViews.list = list.map(function (summary) { return summary.hash ? summary : previous[summary.id]; });
			$.each(DexViews.known, function (id, summary) {
				if (!inList(id)) DexViews.list.push(summary);
			});
			addFormats();
			if (app.rooms[''] && !app.rooms[''].curFormat) app.rooms[''].updateFormats();
			needTeamFormats();
			needStarredFormats();
			var changed = {};
			$.each(DexViews.list, function (i, summary) {
				var old = previous[summary.id];
				if (!old || old.hash === summary.hash && old.updated === summary.updated) return;
				changed[summary.id] = 1;
				delete DexViews.entries[summary.id];
			});
			$.each(DexViews.formats, function (formatid, summary) {
				if (changed[summary.id]) delete DexViews.formatDetails[formatid];
			});
			var teambuilder = app.rooms.teambuilder;
			if (teambuilder) teambuilder.updateFolderList();
			var teamDex = teambuilder && teambuilder.curTeam && formatDex(teambuilder.curTeam.format);
			if (teamDex && changed[teamDex.id]) useTeamDex(teambuilder);
			$.each(dexRooms(), function (i, room) {
				room.update();
			});
			if (app.rooms.rooms) app.rooms.rooms.updateDexSearch();
		});
		app.on('response:dexchanged', function (ids) {
			var listed = false;
			$.each(ids || [], function (i, id) {
				var summary = DexViews.known[id];
				if (!summary) {
					listed = true;
					return;
				}
				DexViews.query(summary.password ? id + '-' + summary.password + 'pw' : id).then(DexViews.know, function () {
					delete DexViews.known[id];
					$.each(dexRooms(), function (j, room) {
						if (room.dexid === id) room.viewQuerying = false;
					});
					app.trigger('response:dexes', DexViews.list.filter(function (other) { return other.id !== id; }));
				});
			});
			if (listed) app.send('/crq dexes');
		});
		app.on('response:dexcreate response:dexedit', function (data) {
			if (!data) return;
			if (data.dex) DexViews.layers[data.dex.hash] = DexViews.layers[data.dex.hash] || Promise.resolve(data.dex);
			if (data.entries) preloaded[data.id] = { hash: data.hash, entries: data.entries };
			var editing = dexRooms().filter(function (room) { return room.dexInFlight; })[0];
			if (editing && editing.answerDexEdit(data)) return;
			showSaveProblems(data.error ? [data.error] : [], data.stale);
			var room = dexRoom(data.id);
			if (room && room.saveState === 'saving') room.setSaveState(data.error ? 'failed' : 'saved');
			if (data.formatid) {
				delete DexViews.formatDetails[data.formatid];
				if (room) room.dexFormat = data.formatid;
			}
			listDexes(data.dexes);
			if (data.id) openDexPage(app, data.id);
		});
		app.on('response:dexfork response:dexforkline', function (data) {
			if (!data) return;
			app.addPopup(Popup, { htmlMessage: data.error ? BattleLog.escapeHTML(data.error) : BattleLog.sanitizeHTML(data.html) });
			app.send('/crq dexes');
		});
		$.each(['dex', 'dexsearch', 'dexhome', 'dexformatsearch', 'dexentries', 'dexeffect', 'dexformat', 'dexrules', 'dexstorage', 'dexsource', 'dexcredits', 'dexsetcredits', 'dexcreditsearch', 'dexeditors', 'dexrandbats', 'dexsetrandbats', 'dextoken', 'dexhost'], function (i, cmd) {
			app.on('response:' + cmd, function (data) {
				answer(cmd, data);
			});
		});
		app.on('init:formats', function () {
			if (DexViews.list.length) {
				addFormats();
				if (app.rooms.rooms) app.rooms.rooms.updateDexSearch();
			} else {
				app.send('/crq dexes');
			}
		});
		app.on('response:dexgens', DexViews.setGens);
		app.on('response:ladderqueue', function (queue) {
			ladderQueue = queue || {};
			$('#lobby-userlist-queue').html(ladderSearchesHTML());
		});
		app.on('init:socketopened', function () {
			app.send('/crq dexgens');
			app.send('/crq dexes');
			needHome().then(function () {}, function () {});
		});
		if (window.BattleFormats) app.send('/crq dexes');
		app.user.on('change:named', function () {
			if (app.user.get('named')) app.send('/crq dexes');
			app.send('/crq dexstorage');
		});
		app.on('response:dexstorage', function (data) {
			if (!data) return;
			DexViews.canCreate = data.create;
			DexViews.tools = data.tools;
			if (app.rooms['']) app.rooms[''].updateDexBuilder();
			if (app.rooms.rooms) app.rooms.rooms.updateDexSearch();
		});

		DexViews.indexSearch();

		var getTypedSearch = DexSearch.prototype.getTypedSearch;
		DexSearch.prototype.getTypedSearch = function (searchType, format, speciesOrSet) {
			var summary = format && formatDex(format);
			var view = summary && DexViews.views[summary.hash];
			if (!view) return getTypedSearch.apply(this, arguments);
			var search = getTypedSearch.call(this, searchType, viewFormat(summary, toID(format)), speciesOrSet);
			if (!search) return search;
			search.dex = view.dex;
			search.dexView = view;
			search.formatDetails = DexViews.formatDetails[toID(format)];
			if (search.formatDetails) setTierStyle(search, search.formatDetails);
			var table = SEARCH_TABLES[searchType];
			if (!table) return search;
			var getDefaultResults = search.getDefaultResults;
			search.getDefaultResults = function () {
				return listRegular(getDefaultResults.apply(this, arguments), searchType, Object.keys(view[table]).filter(function (id) {
					return DexViews.custom[table][id] && !view[table][id].isPokeball;
				}));
			};
			return search;
		};

		var inFormatDex = function (formatid, callback) {
			var summary = formatid && formatDex(formatid);
			var view = summary && DexViews.views[summary.hash];
			if (!view) return callback(formatid);
			var mod = Dex.mod;
			Dex.mod = function () { return view.dex; };
			try {
				return callback(viewFormat(summary, toID(formatid)));
			} finally {
				Dex.mod = mod;
			}
		};
		var StatGuesser = window.BattleStatGuesser;
		var StatOptimizer = window.BattleStatOptimizer;
		window.BattleStatGuesser = function (formatid) {
			return inFormatDex(formatid, function (id) { return new StatGuesser(id); });
		};
		window.BattleStatOptimizer = function (set, formatid) {
			return inFormatDex(formatid, function (id) { return StatOptimizer(set, id); });
		};

		var TypedSearch = window.BattleTypedSearch;

		var find = DexSearch.prototype.find;
		DexSearch.prototype.find = function (query) {
			var changed = find.apply(this, arguments);
			var view = this.typedSearch && this.typedSearch.dexView;
			if (!this.results) return changed;
			if (view && !DexViews.entries[view.dexid]) loadEntries(view.dexid);
			var filter = this.typedSearch && this.typedSearch.dexFilter;
			this.results = this.results.filter(function (row) {
				return filter ? filter(row) : shownInDex(view, row);
			}).filter(function (row, index, rows) {
				return row[0] !== 'header' || (rows[index + 1] && rows[index + 1][0] !== 'header');
			});
			return changed;
		};
		var PokemonSearch = Object.getPrototypeOf(getTypedSearch('pokemon'));
		var MoveSearch = Object.getPrototypeOf(getTypedSearch('move'));
		var ItemSearch = Object.getPrototypeOf(getTypedSearch('item'));
		var AbilitySearch = Object.getPrototypeOf(getTypedSearch('ability'));

		function learnsetOf(view, id) {
			if (view.Learnsets[id]) return view.Learnsets[id].learnset;
			var learnset = BattleTeambuilderTable.learnsets[id];
			if (!learnset) return null;
			var moves = {};
			for (var moveid in learnset) {
				if (learnset[moveid].includes(String(view.gen))) moves[moveid] = 1;
			}
			return moves;
		}

		DexViews.learnsetOf = learnsetOf;

		function firstLearnsetid(view, search, speciesid) {
			if (learnsetOf(view, speciesid)) return speciesid;
			var species = search.dex.species.get(speciesid);
			if (!species.exists) return '';
			var base = toID(typeof species.battleOnly === 'string' ? species.battleOnly : species.baseSpecies);
			return learnsetOf(view, base) ? base : '';
		}

		function learnableMoves(search, speciesid) {
			var view = search.dexView;
			var moves = {};
			var learnsetid = firstLearnsetid(view, search, speciesid);
			var seen = {};
			while (learnsetid && !seen[learnsetid]) {
				seen[learnsetid] = 1;
				var learnset = learnsetOf(view, learnsetid);
				for (var moveid in learnset) moves[moveid] = 1;
				learnsetid = search.nextLearnsetid(learnsetid, speciesid, true);
			}
			return moves;
		}

		var canLearn = TypedSearch.prototype.canLearn;
		TypedSearch.prototype.canLearn = function (speciesid, moveid) {
			if (!this.dexView) return canLearn.apply(this, arguments);
			return !!learnableMoves(this, speciesid)[moveid];
		};

		function nameForme(pokemon) {
			if (!pokemon.forme || pokemon.name.endsWith('-' + pokemon.forme)) return pokemon;
			var species = Object.create(pokemon);
			species.forme = '';
			return species;
		}

		var renderPokemonRow = BattleSearch.prototype.renderPokemonRow;
		BattleSearch.prototype.renderPokemonRow = function (pokemon, matchStart, matchLength, errorMessage, attrs) {
			return renderPokemonRow.call(this, nameForme(pokemon), matchStart, matchLength, errorMessage, attrs);
		};

		var renderTaggedPokemonRowInner = BattleSearch.prototype.renderTaggedPokemonRowInner;
		BattleSearch.prototype.renderTaggedPokemonRowInner = function (pokemon, tag, errorMessage) {
			return renderTaggedPokemonRowInner.call(this, nameForme(pokemon), tag, errorMessage);
		};

		var getTier = TypedSearch.prototype.getTier;
		TypedSearch.prototype.getTier = function (species) {
			if (!this.dexView) return getTier.apply(this, arguments);
			var view = searchView(this);
			var override = view !== 'vgc' && this.tierOverrides && this.tierOverrides[species.id];
			var field = TIER_FIELDS[view] || 'tier';
			if (override && override[field]) return override[field];
			var data = DexViews.tierData(this.dexView, species);
			if (view === 'vgc') {
				var tags = this.dex.species.get(species.baseSpecies).tags || [];
				if (species.isNonstandard && species.isNonstandard !== 'Unobtainable') return 'Illegal';
				if (tags.includes('Mythical')) return 'Mythical';
				if (tags.includes('Restricted Legendary')) return 'Restricted Legendary';
				if (data.tier === 'NFE' || data.tier === 'LC') return data.tier;
				return 'Regular';
			}
			var tier = (field !== 'tier' ? data[field] : '') || data.tier ||
				((data.doublesTier || data.natDexTier) && 'Illegal');
			if (tier && field === 'doublesTier' && !DOUBLES_TIERS.includes(tier)) return '(DUU)';
			if (tier) return tier;
			var formatType = this.formatType;
			this.formatType = field === 'doublesTier' ? 'doubles' : field === 'natDexTier' ? 'natdex' : formatType;
			tier = getTier.apply(this, arguments);
			this.formatType = formatType;
			return tier;
		};

		var getPokemonResults = PokemonSearch.getBaseResults;
		PokemonSearch.getBaseResults = function () {
			if (!this.dexView) return getPokemonResults.apply(this, arguments);
			var self = this;
			var view = searchView(this);
			var tiers = {};
			for (var id in this.dexPool || this.dexView.species) {
				var species = this.dex.species.get(id);
				if (!species.exists) continue;
				var tier = view === 'dexorder' ? 'Pok\u00e9mon' : this.getTier(species) || 'Illegal';
				if ((tier === 'Illegal' || view === 'dexorder') && NONSTANDARD_ORDER.includes(species.isNonstandard)) tier = ':' + species.isNonstandard;
				(tiers[tier] || (tiers[tier] = [])).push(species);
			}
			var order = Object.keys(tiers).sort(function (a, b) {
				var i = a.charAt(0) === ':' ? TIERS.length + NONSTANDARD_ORDER.indexOf(a.slice(1)) : TIERS.indexOf(a);
				var j = b.charAt(0) === ':' ? TIERS.length + NONSTANDARD_ORDER.indexOf(b.slice(1)) : TIERS.indexOf(b);
				if (i < 0) i = TIERS.length - 2;
				if (j < 0) j = TIERS.length - 2;
				return i - j || (a < b ? -1 : a > b ? 1 : 0);
			});
			var results = [];
			for (var i = 0; i < order.length; i++) {
				if ((order[i] === 'Illegal' || order[i].charAt(0) === ':') && this.formatDetails || view === 'lc' && order[i] !== 'LC') continue;
				results.push(['header', order[i].charAt(0) === ':' ? NONSTANDARD[NONSTANDARD_ORDER.indexOf(order[i].slice(1))][1] + " Pok\u00e9mon" : tierHeader(order[i])]);
				tiers[order[i]].sort(function (a, b) { return a.num - b.num || (a.name < b.name ? -1 : 1); });
				for (var j = 0; j < tiers[order[i]].length; j++) results.push(['pokemon', tiers[order[i]][j].id]);
			}
			var legal = this.formatDetails && this.formatDetails.legal;
			return dropEmptyHeaders(results.filter(function (row) {
				return row[0] !== 'pokemon' || !self.dex.species.get(row[1]).isCosmeticForme && (!legal || legal[row[1]]);
			}));
		};

		var getMoveResults = MoveSearch.getBaseResults;
		MoveSearch.getBaseResults = function () {
			if (!this.dexView || !this.species) return getMoveResults.apply(this, arguments);
			var view = this.dexView;
			var species = this.dex.species.get(this.species);
			var learned = learnableMoves(this, species.id);
			var format = this.format;
			if (learned.sketch || format.includes('hackmons') || format.endsWith('bh') || format.includes('customgame')) {
				for (var id in BattleMovedex) {
					var move = this.dex.moves.get(id);
					if (move.exists && !move.isMax && !move.isZ) learned[move.id] = 1;
				}
			}
			var moves = Object.keys(learned).filter(function (moveid) {
				return this.dex.moves.get(moveid).exists;
			}, this).sort();
			var usable = [];
			var useless = [];
			for (var i = 0; i < moves.length; i++) {
				var isUsable = DexViews.custom.Moves[moves[i]] && view.Moves[moves[i]] ||
					this.moveIsNotUseless(moves[i], species, moves, this.set);
				(isUsable ? usable : useless).push(['move', moves[i]]);
			}
			if (usable.length) usable.unshift(['header', "Moves"]);
			if (useless.length) useless.unshift(['header', "Usually useless moves"]);
			return usable.concat(useless);
		};

		$.each([[MoveSearch, 'Moves', 'move', "moves"], [AbilitySearch, 'Abilities', 'ability', "abilities"], [ItemSearch, 'Items', 'item', "items"]], function (i, info) {
			var getDefaultResults = info[0].getDefaultResults;
			info[0].getDefaultResults = function () {
				var results = getDefaultResults.apply(this, arguments);
				var view = this.dexid && this.dexView;
				var entries = view && DexViews.entries[this.dexid];
				if (view && !entries) loadEntries(this.dexid);
				if (!entries) return results;
				var dexRows = [];
				var listed = {};
				$.each([[entries.custom[info[1]], "Custom "], [entries.modified[info[1]], "Modified "]], function (j, group) {
					var ids = group[0].filter(function (id) { return view[info[1]][id] && !view[info[1]][id].isPokeball; }).sort();
					for (var k = 0; k < ids.length; k++) listed[ids[k]] = 1;
					if (ids.length) dexRows.push(['header', group[1] + info[3]]);
					dexRows = dexRows.concat(ids.map(function (id) { return [info[2], id]; }));
				});
				if (results.length && results[0][0] !== 'header') results = [['header', info[1]]].concat(results);
				if (!dexRows.length) return results;
				results = results.filter(function (row) { return !listed[row[1]]; });
				return dexRows.concat(results);
			};
		});
	});

	function listRegular(results, searchType, ids) {
		var regular = toSet(ids);
		results = results.filter(function (row) { return row[0] !== searchType || !regular[row[1]]; });
		var end = results.findIndex(function (row) { return row[0] === 'header' && row[1] === SEARCH_TABLES[searchType]; }) + 1;
		ids.sort().forEach(function (id) {
			while (end < results.length && results[end][0] !== 'header' && (results[end][1] < id || results[end][1] === 'noability')) end++;
			results.splice(end, 0, [searchType, id]);
		});
		return results;
	}

	function shownInDex(view, row) {
		var table = DexViews.custom[ENTRY_TABLES[row[0]]] && ENTRY_TABLES[row[0]];
		if (!table || !view) return !table || !DexViews.custom[table][row[1]];
		if (table === 'Pokedex') return !!view.species[row[1]];
		var entries = DexViews.entries[view.dexid];
		return entries ? !!entries[table][row[1]] : !DexViews.custom[table][row[1]] || !!view[table][row[1]];
	}

	function learnRows(titles, learned, inherited, others, editable) {
		$.each([learned, inherited, others], function (i, list) {
			list.sort(function (a, b) { return a[1] < b[1] ? -1 : 1; });
		});
		var results = [['header', titles[0] + " (" + learned.length + ")"]].concat(learned);
		if (inherited.length) results = results.concat([['header', "From pre-evolutions (" + inherited.length + ")"]], inherited);
		return editable ? results.concat([['header', titles[1]]], others) : results;
	}

	function showSaveProblems(errors, stale) {
		if (errors.length) {
			app.addPopup(Popup, {
				message: (errors.length === 1 ? "Your change was rejected for the following reason:" : "Your changes were rejected for the following reasons:") +
					"\n\n- " + errors.join('\n- ')
			});
		} else if (stale) {
			app.addPopup(Popup, {
				htmlMessage: stale.map(function (problem) { return BattleLog.escapeHTML(problem); }).join('<br />')
			});
		}
	}

	function listDexes(dexes) {
		if (dexes) app.trigger('response:dexes', dexes);
		else app.send('/crq dexes');
	}

	function canEdit(summary) {
		return [summary.owner].concat(summary.editors || []).some(function (name) { return toID(name) === app.user.get('userid'); });
	}

	function viewSearch(search, view, extend) {
		search.engine.getTypedSearch = function (searchType, format, speciesOrSet) {
			var typedSearch = DexSearch.prototype.getTypedSearch.call(this, searchType, format, speciesOrSet);
			if (!typedSearch) return typedSearch;
			typedSearch.dex = view.dex;
			typedSearch.dexView = view;
			if (extend) extend(typedSearch, searchType);
			return typedSearch;
		};
	}

	function panelSearch($results) {
		var search = new BattleSearch($results, $results);
		$results.off('scroll').on('scroll', function () {
			search.updateScroll();
		});
		search.$viewport = {
			scrollTop: function () {
				return $results.scrollTop();
			},
			height: function () {
				return $results.css('overflow-y') === 'visible' ? 0 : $results.height();
			}
		};
		return search;
	}

	function dexEntryResults(dexid) {
		return function (typedSearch, searchType) {
			typedSearch.dexid = dexid;
			if (searchType === 'pokemon') {
				typedSearch.getBaseResults = function () {
					var dex = this.dex;
					var entries = !this.dexPool && DexViews.entries[dexid];
					var custom = toSet(entries ? entries.custom.Pokedex || [] : []);
					var modified = toSet(entries ? entries.modified.Pokedex || [] : []);
					var ids = Object.keys(this.dexPool || this.dexView.species).filter(function (id) {
						var species = dex.species.get(id);
						return species.exists && !species.isCosmeticForme;
					}).sort(function (a, b) {
						return dex.species.get(a).name.localeCompare(dex.species.get(b).name);
					});
					var category = function (id) {
						var value = dex.species.get(id).isNonstandard;
						return NONSTANDARD_ORDER.includes(value) ? value : '';
					};
					var results = [];
					$.each([["Custom Pok\u00e9mon", custom], ["Modified Pok\u00e9mon", modified], ["Pok\u00e9mon", '']].concat(NONSTANDARD.map(function (entry) {
						return [entry[1] + " Pok\u00e9mon", entry[0]];
					})), function (i, group) {
						var rows = ids.filter(function (id) {
							return typeof group[1] === 'object' ? !!group[1][id] : !custom[id] && !modified[id] && category(id) === group[1];
						});
						if (rows.length) results.push(['header', group[0]]);
						results = results.concat(rows.map(function (id) { return ['pokemon', id]; }));
					});
					return results;
				};
				return;
			}
			var table = SEARCH_TABLES[searchType];
			if (!table) return;
			typedSearch.getBaseResults = function () {
				var shown = DexViews.entries[dexid];
				var pool = this.dexPool;
				var getter = this.dex[GETTERS[table]];
				var view = this.dexView;
				var mine = toSet(shown && !pool ? shown.custom[table].concat(shown.modified[table]) : []);
				var seen = {};
				var groups = {};
				var results = this.getDefaultResults().filter(function (row) {
					if (row[0] !== searchType) return true;
					seen[row[1]] = 1;
					return pool ? !!pool[row[1]] : !!shown && !!shown[table][row[1]];
				});
				var others = Object.keys(pool || (shown ? shown[table] : {})).filter(function (id) { return !seen[id]; }).sort();
				if (shown && !pool) {
					var regular = Object.keys(shown[table]).filter(function (id) { return DexViews.custom[table][id] && !mine[id]; });
					results = listRegular(results, searchType, regular);
					regular = toSet(regular);
					others = others.filter(function (id) { return !regular[id]; });
				}
				if (others.length) {
					results = results.concat([['header', "Other " + table.toLowerCase()]], others.map(function (id) {
						return [searchType, id];
					}));
				}
				results = dropEmptyHeaders(results.filter(function (row) {
					var value = row[0] === searchType && !mine[row[1]] && (DexViews.custom[table][row[1]] ? view[table][row[1]] || {} : getter.get(row[1])).isNonstandard;
					if (!NONSTANDARD_ORDER.includes(value)) return true;
					(groups[value] || (groups[value] = [])).push(row);
					return false;
				}));
				$.each(NONSTANDARD, function (i, entry) {
					var rows = groups[entry[0]];
					if (!rows) return;
					rows.sort(function (a, b) { return a[1] < b[1] ? -1 : 1; });
					results = results.concat([['header', entry[1] + " " + table.toLowerCase()]], rows);
				});
				return results;
			};
		};
	}

	var selections = [];

	function selectable(search, options) {
		var sel = { on: false, picked: {}, base: {}, anchor: '', pressed: false, timer: null };
		var copy = function (picked) {
			return $.extend({}, picked);
		};
		var rows = function () {
			var type = options.type();
			return (search.resultSet || []).filter(function (row) {
				return row[0] === type && options.canSelect(toID(row[1]));
			}).map(function (row) { return toID(row[1]); });
		};
		var refresh = function () {
			var type = options.type();
			$(options.$bar()).closest('p').toggleClass('dexselectmode', sel.on);
			$(search.el).toggleClass('dexselecting', sel.on).find('a[data-entry]').each(function () {
				var entry = this.dataset.entry.split('|');
				$(this).toggleClass('cur', sel.on && entry[0] === type && !!sel.picked[toID(entry[1])]);
			});
			render();
		};
		var render = function () {
			var $bar = options.$bar();
			$bar.off('click.dexselect').on('click.dexselect', 'button[data-select], button[data-select-action]', function (e) {
				e.preventDefault();
				e.stopPropagation();
				var command = this.dataset.select;
				if (command === 'start') return sel.start();
				if (command === 'stop') return sel.stop();
				if (command === 'all') return sel.all();
				var action = options.actions()[this.dataset.selectAction];
				var ids = Object.keys(sel.picked).filter(action.applies);
				if (ids.length) action.run(ids, this, sel.stop);
			});
			if (!options.enabled()) return $bar.empty();
			if (!sel.on) {
				return $bar.html('<button class="button" data-select="start"><i class="fa fa-check-square-o"></i> Multi-select</button>');
			}
			var ids = Object.keys(sel.picked);
			var buf = '<button class="button" data-select="stop" title="Cancel"><i class="fa fa-times"></i></button> <strong>' + ids.length + ' selected</strong>';
			$.each(options.actions(), function (i, action) {
				var count = ids.filter(action.applies).length;
				if (!count) return;
				buf += ' <button class="button" data-select-action="' + i + '"><i class="fa fa-' + action.icon + '"></i> <strong>' + action.label + '</strong>' +
					(count !== ids.length ? ' (' + count + ')' : '') + '</button>';
			});
			$bar.html(buf + ' <button class="button" data-select="all" title="Select all"><i class="fa fa-check-square"></i> All</button>');
		};
		var toggle = function (id) {
			if (sel.picked[id]) delete sel.picked[id];
			else sel.picked[id] = 1;
			sel.anchor = id;
			sel.base = copy(sel.picked);
		};
		var range = function (id, add) {
			if (add) sel.base = copy(sel.picked);
			var list = rows();
			var from = list.indexOf(sel.anchor);
			var to = list.indexOf(id);
			if (from < 0) from = to;
			sel.picked = copy(sel.base);
			for (var i = Math.min(from, to); i <= Math.max(from, to); i++) sel.picked[list[i]] = 1;
		};
		var pick = function (target, shift, add) {
			var entry = target.dataset.entry.split('|');
			if (entry[0] !== options.type()) return false;
			var id = toID(entry[1]);
			if (!sel.on) {
				if (!(add || shift) || !options.enabled()) return false;
				sel.start();
			}
			if (!options.canSelect(id)) return true;
			if (shift && sel.anchor) range(id, add);
			else toggle(id);
			refresh();
			return true;
		};
		sel.start = function () {
			sel.on = true;
			sel.picked = {};
			sel.base = {};
			sel.anchor = '';
			if (selections.indexOf(sel) < 0) selections.push(sel);
			refresh();
		};
		sel.stop = function () {
			sel.on = false;
			sel.picked = {};
			refresh();
		};
		sel.render = refresh;
		sel.visible = function () {
			return $(search.el).is(':visible');
		};
		sel.all = function () {
			$.each(rows(), function (i, id) { sel.picked[id] = 1; });
			sel.base = copy(sel.picked);
			refresh();
		};
		sel.click = function (e) {
			if (sel.pressed) {
				sel.pressed = false;
				return true;
			}
			if (!sel.on && !e.ctrlKey && !e.metaKey && !e.shiftKey) return false;
			return pick(e.currentTarget, e.shiftKey, e.ctrlKey || e.metaKey);
		};
		var renderRow = search.renderRow;
		search.renderRow = function (id, type, matchStart, matchLength, errorMessage, attrs) {
			if (sel.on && type === options.type() && sel.picked[toID(id)]) attrs = attrs ? attrs.replace('class="', 'class="cur ') : ' class="cur"';
			return renderRow.call(this, id, type, matchStart, matchLength, errorMessage, attrs);
		};
		var clear = function () {
			clearTimeout(sel.timer);
			sel.timer = null;
		};
		$(search.el).addClass('dexselectable').on('pointerdown', 'a[data-entry]', function (e) {
			var event = e.originalEvent;
			sel.pressed = false;
			if (event.pointerType === 'mouse' || !options.enabled()) return;
			var target = this;
			sel.point = [event.clientX, event.clientY];
			clear();
			sel.timer = setTimeout(function () {
				sel.timer = null;
				sel.pressed = pick(target, sel.on, true);
			}, 500);
		}).on('pointermove', function (e) {
			var event = e.originalEvent;
			if (sel.timer && Math.abs(event.clientX - sel.point[0]) + Math.abs(event.clientY - sel.point[1]) > 10) clear();
		}).on('pointerup pointercancel', clear).on('contextmenu', 'a[data-entry]', function (e) {
			if (sel.pressed || sel.timer) e.preventDefault();
		});
		return sel;
	}

	window.addEventListener('keydown', function (e) {
		var sel = selections.filter(function (each) { return each.on && each.visible(); })[0];
		if (!sel || app.popups.length) return;
		if (e.keyCode === 27) {
			sel.stop();
			e.preventDefault();
		} else if (e.keyCode === 65 && (e.ctrlKey || e.metaKey) && !$(e.target).is('input, textarea, select')) {
			sel.all();
			e.preventDefault();
		}
	}, true);

	function chartHTML(groups, empty) {
		var buf = '';
		$.each(groups, function (i, group) {
			if (group[0]) buf += '<li class="result"><h3>' + group[0] + '</h3></li>';
			buf += group[1].join('');
		});
		return '<ul class="utilichart">' + (buf || '<li class="result"><p><em>' + empty + '</em></p></li>') + '</ul>';
	}

	function chartRowHTML(entry, cols, attrs) {
		return '<li class="result"><a data-entry="' + entry + '"' + (attrs || '') + '>' + cols + '</a></li>';
	}

	function sentenceRowHTML(entry, title, sentence) {
		return chartRowHTML(entry, '<span class="col movenamecol">' + title + '</span> ' +
			'<span class="col dexattrsentence">' + sentence.replace(/___/g, '<span class="dexblank"></span>') + '</span>');
	}

	function rowClasses(search, getClasses) {
		search.renderRow = function (id, type, matchStart, matchLength, errorMessage, attrs) {
			var classes = getClasses(id, type);
			if (classes) attrs = attrs ? attrs.replace('class="', 'class="' + classes.slice(1) + ' ') : ' class="' + classes.slice(1) + '"';
			return BattleSearch.prototype.renderRow.call(this, id, type, matchStart, matchLength, errorMessage, attrs);
		};
	}

	function setTierStyle(search, details) {
		var isChampions = /(^|\+ )champions/.test(details.mod);
		search.isNatDex = details.rules.includes('natdexmod') || NATDEX_MODS.includes(details.mod);
		search.isDoubles = details.gameType === 'doubles' && !isChampions;
		search.isVGC = search.isDoubles && details.rules.includes('flatrules');
		search.isLC = details.rules.includes('littlecup');
		search.tierOverrides = details.tiers || null;
		search.tierView = details.tierview || '';
		if (search.tierView) return;
		var guess = searchView(search);
		var columns = details.tiercolumns || [];
		if (columns.length && !columns.includes(VIEW_COLUMNS[guess])) search.tierView = columns[0];
	}

	function searchView(search) {
		if (search.tierView) return search.tierView;
		return search.isVGC ? 'vgc' : search.isDoubles ? 'doubles' : search.isLC ? 'lc' : search.isNatDex ? 'natdex' : 'singles';
	}

	function tierHeader(tier) {
		if (tier === '(DUU)') return "Below DUU";
		if (tier.charAt(0) === '(') return tier.slice(1, -1) + " by technicality";
		if (tier === 'NFE') return "NFEs not in a higher tier";
		return tier;
	}

	function dropEmptyHeaders(rows, type) {
		return rows.filter(function (row, index) {
			var next = rows[index + 1];
			return row[0] !== 'header' || (next && (type ? next[0] === type : next[0] !== 'header'));
		});
	}

	var cards = {};

	function iconStyle(icon) {
		if (icon.indexOf('.') >= 0) return 'background:transparent url(' + Dex.resourcePrefix + 'sprites/custom/' + icon + ') no-repeat center / contain;image-rendering:pixelated';
		return Object.getPrototypeOf(Dex).getPokemonIcon.call(Dex, icon);
	}

	function cardFormats(summary) {
		var gen = !summary.owner && /^gen\d$/.test(summary.id);
		return summary.formats.map(function (each) {
			var format = window.BattleFormats && BattleFormats[each.id];
			return {
				id: each.id, name: each.name, dexid: gen ? '' : summary.id,
				ladder: format ? !!format.searchShow : !!each.ladder, challenge: format ? !!format.challengeShow : true,
				build: format ? !!format.isTeambuilderFormat : each.name.slice(-11) !== 'Custom Game'
			};
		}).filter(function (each) {
			return !gen || each.ladder || each.challenge;
		});
	}

	function updatedText(time) {
		var hours = Math.floor((Date.now() - time) / (60 * 60 * 1000));
		if (hours < 1) return 'just now';
		if (hours < 24) return hours + 'h ago';
		if (hours < 30 * 24) return Math.floor(hours / 24) + 'd ago';
		if (hours < 365 * 24) return Math.floor(hours / (30 * 24)) + 'mo ago';
		return Math.floor(hours / (365 * 24)) + 'y ago';
	}

	function dexCard(summary) {
		cards[summary.id] = summary;
		var groups = (summary.icons || []).filter(function (group) { return group.length; });
		var icon = groups.length ? groups[0][Math.floor(Math.random() * groups[0].length)] : '';
		var formats = cardFormats(summary);
		var editors = summary.editors || [];
		var counts = (summary.counts || []).map(function (count) {
			return '<li><span class="dexcardkind">' + count.name + '</span><span class="dexcardchanges">' + (count.custom ? '<span class="dexcardnew" title="New">+' + count.custom + '</span> ' : '') +
				(count.modified ? '<span class="dexcardedited" title="Edited">~' + count.modified + '</span> ' : '') +
				(count.removed ? '<span class="dexcardremoved" title="Removed">&minus;' + count.removed + '</span>' : '') +
				'</span><span class="dexcardtotal">' + count.total + '</span></li>';
		}).join('');
		return '<div class="blocklink dexcard" data-card="' + BattleLog.escapeHTML(summary.id) + '" title="' + BattleLog.escapeHTML(summary.description || '') + '">' +
			'<span class="picon" data-icon="' + BattleLog.escapeHTML(icon) + '" style="' + iconStyle(icon) + '"></span>' +
			'<a class="dexcardname" href="' + app.root + dexLink(summary) + '" data-dex="' + BattleLog.escapeHTML(summary.id) + '"><strong>' + (/^gen\d$/.test(summary.id) ? '' : '[Gen ' + DexViews.genOf(summary.mod) + '] ') + BattleLog.escapeHTML(summary.name) + '</strong></a>' +
			(summary.owner ? '<span class="dexcardby">by ' + DexViews.ui.usernameHTML(summary.owner) +
			(editors.length ? ' <small title="Edited by ' + BattleLog.escapeHTML(editors.join(', ')) + '">+' + editors.length + '</small>' : '') + '</span>' : '<small>Main games</small>') +
			'<ul class="dexcardcounts">' + counts + '</ul>' +
			'<p><button class="dexcardformats" name="openCardFormats"' + (formats.length ? '' : ' disabled') + '>' + formats.length + (formats.length === 1 ? ' format' : ' formats') + ' <i class="fa fa-caret-right"></i></button>' +
			(summary.updated ? '<small title="Last updated ' + new Date(summary.updated).toLocaleDateString() + '">Updated ' + updatedText(summary.updated) + '</small>' : '&nbsp;') + '</p></div>';
	}

	function dexSection(title, list, extra) {
		if (!list.length && !extra) return '';
		return '<h2 class="rooms-chatrooms">' + BattleLog.escapeHTML(title) + '</h2>' + (extra || '') + list.map(dexCard).join('');
	}

	function gensHTML(gens) {
		if (!gens.length) return '';
		return '<p class="dexgens"><small>Main games:</small> ' + gens.map(function (summary) {
			return '<a class="button" href="' + app.root + dexLink(summary) + '" data-dex="' + BattleLog.escapeHTML(summary.id) + '">' + BattleLog.escapeHTML(summary.name) + '</a>';
		}).join(' ') + '</p>';
	}

	var CardFormatPopup = Popup.extend({
		initialize: function (data) {
			var format = this.format = data.format;
			this.$el.html('<ul class="popupmenu">' +
				(format.ladder ? '<li><button class="option" name="pick" value="ladder"><i class="fa fa-trophy"></i> Ladder</button></li>' : '') +
				(format.challenge ? '<li><button class="option" name="pick" value="challenge"><i class="fa fa-user"></i> Challenge</button></li>' : '') +
				(format.build ? '<li><button class="option" name="pick" value="build"><i class="fa fa-pencil"></i> Teambuilder</button></li>' : '') + '</ul>');
		},
		pick: function (action) {
			var format = this.format;
			app.dismissPopups();
			withDex(format.dexid, function () {
				if (action === 'ladder') ladderFormat(format.id);
				if (action === 'challenge') challengeFormat(format.id);
				if (action === 'build') buildFormat(format.id);
			});
		}
	});

	var dexSearchPane = {
		dexSearchHTML: function () {
			return '<div class="dexsearchpage"><h2>Dex search</h2><p><form class="dexsearch"><input type="search" name="dexsearch" class="textbox" placeholder="dex, format or creator" autocomplete="off"/><button type="submit" class="button">Search</button></form></p>' +
				'<div class="dexresults"><p><em style="font-size:20pt">Loading...</em></p></div></div>';
		},
		submitDexSearch: function (e) {
			e.preventDefault();
			this.updateDexSearch();
		},
		updateDexSearch: function () {
			var $results = this.$('.dexresults');
			if (!$results.length || !DexViews.list.length) return;
			var query = toID(this.$('input[name=dexsearch]').val());
			clearTimeout(this.dexSearchTimer);
			this.stopDexCard();
			var self = this;
			if (!query) {
				var home = DexViews.home || { gens: [], dexes: [] };
				$results.html(dexSection("Official dexes", DexViews.list.filter(function (summary) { return summary.official && !/^gen\d$/.test(summary.id); }), gensHTML(home.gens)) +
					dexSection("Popular community dexes", home.dexes));
				if (this.dexHome === DexViews.home && DexViews.home) return;
				needHome().then(function (data) {
					self.dexHome = data;
					self.updateDexSearch();
				}, function () {});
				return;
			}
			var text = $.trim(this.$('input[name=dexsearch]').val());
			this.dexSearchTimer = setTimeout(function () {
				request('dexsearch', text).then(function (data) {
					if ($.trim(self.$('input[name=dexsearch]').val()) !== text) return;
					var gens = (DexViews.home ? DexViews.home.gens : []).filter(function (summary) {
						return toID(summary.name).includes(query) || cardFormats(summary).some(function (each) { return toID(each.name).includes(query); });
					});
					$results.html(
						dexSection("Official dexes", data.dexes.filter(function (summary) { return summary.official; }), gensHTML(gens)) +
						dexSection("Community dexes", data.dexes.filter(function (summary) { return !summary.official; })) ||
						'<p><em>No dexes, formats or users match "' + BattleLog.escapeHTML(text) + '".</em></p>'
					);
				}, function () {});
			}, 200);
		},
		clickDex: function (e) {
			e.preventDefault();
			e.stopImmediatePropagation();
			openDexPage(app, e.currentTarget.dataset.dex, this.isSideRoom);
		},
		clickDexCard: function (e) {
			if ($(e.target).closest('button, .username').length) return;
			openDexPage(app, e.currentTarget.dataset.card, this.isSideRoom);
		},
		clickCardUser: function (e) {
			e.preventDefault();
			e.stopImmediatePropagation();
			app.addPopup(UserPopup, { name: $(e.currentTarget).data('name'), sourceEl: e.currentTarget });
		},
		cycleDexCard: function (e) {
			var summary = cards[e.currentTarget.dataset.card];
			var icons = [].concat.apply([], summary && summary.icons || []);
			var $icon = $(e.currentTarget).find('.picon');
			var index = icons.indexOf($icon.attr('data-icon'));
			this.stopDexCard();
			if (icons.length < 2) return;
			var self = this;
			var next = this.dexCardNext = function () {
				index = (index + 1) % icons.length;
				var icon = icons[index];
				var start = Date.now();
				var show = function () {
					if (self.dexCardNext !== next) return;
					self.dexCardTimer = setTimeout(function () {
						$icon.attr('data-icon', icon).attr('style', iconStyle(icon));
						next();
					}, Math.max(0, CARD_ICON_TIME - (Date.now() - start)));
				};
				if (icon.indexOf('.') < 0) return show();
				var image = new Image();
				image.onload = image.onerror = show;
				image.src = Dex.resourcePrefix + 'sprites/custom/' + icon;
			};
			next();
		},
		stopDexCard: function () {
			clearTimeout(this.dexCardTimer);
			this.dexCardNext = null;
		},
		openCardFormats: function (value, button) {
			var summary = cards[$(button).closest('.dexcard').attr('data-card')];
			var formats = cardFormats(summary);
			withDex(formats[0].dexid, function () {
				app.addPopup(DexViews.ui.DexFormatPopup, {
					format: '', sourceEl: $(button), section: summary.name, dexid: summary.id, stay: true,
					formats: summary.owner ? null : formats.map(function (each) { return each.id; }),
					onselect: function (formatid) {
						app.addPopup(CardFormatPopup, { format: formats.filter(function (each) { return each.id === formatid; })[0] });
					}
				});
			});
		}
	};

	function findFormats() {
		app.joinRoom('rooms');
	}

	var roomsInitialize = window.RoomsRoom.prototype.initialize;
	_.extend(window.RoomsRoom.prototype, dexSearchPane, {
		events: _.extend({
			'input input[name=dexsearch]': 'updateDexSearch',
			'submit form.dexsearch': 'submitDexSearch',
			'click a[data-dex]': 'clickDex',
			'click .dexcard .username': 'clickCardUser',
			'click .dexcard': 'clickDexCard',
			'mouseenter .dexcard': 'cycleDexCard',
			'mouseleave .dexcard': 'stopDexCard'
		}, window.RoomsRoom.prototype.events),
		initialize: function () {
			roomsInitialize.apply(this, arguments);
			this.$('select[name=sections], button[name=toggleMoreRooms], button[name=joinRoomPopup]').parent().remove();
			this.$('.pad > p:empty').remove();
			this.$('.pad').append('<div class="dexroomlinks"><a href="https://discord.com/invite/vsEN6mzuNj" target="_blank" class="blocklink"><small style="float:right">(2800+ members)</small><strong><i class="fa fa-comments-o"></i> Discord<br /></strong><small>The Pok&eacute;athlon Discord.</small></a></div>');
			this.updateDexSearch();
		},
		updateDexSearch: function () {
			if (!DexViews.tools) {
				this.$('.dexsearchpage').remove();
				return;
			}
			if (!this.$('.dexsearchpage').length) this.$('.pad').append(this.dexSearchHTML());
			dexSearchPane.updateDexSearch.apply(this, arguments);
		}
	});

	$.each(['search', 'makeChallenge', 'acceptChallenge'], function (i, name) {
		var original = window.MainMenuRoom.prototype[name];
		window.MainMenuRoom.prototype[name] = function (value, target) {
			playFormat($(target).closest('form, .pm-window').find('button[name=format]').val());
			return original.apply(this, arguments);
		};
	});

	var menuInitialize = window.MainMenuRoom.prototype.initialize;
	_.extend(window.MainMenuRoom.prototype, {
		initialize: function () {
			menuInitialize.apply(this, arguments);
			this.updateDexBuilder();
			if (Config.ladderBots === false) this.$('input[name=allowbots]').closest('p').remove();
		},
		updateDexBuilder: function () {
			var $button = this.$('button[name=openDexBuilder]');
			if (!!DexViews.tools === !!$button.length) return;
			if (!DexViews.tools) {
				$button.parent().remove();
				this.$('.mainmenu .menugroup .button').each(function () {
					this.className = $(this).data('class');
				});
				return;
			}
			this.$('button[name=joinRoom][value=teambuilder]').parent().after('<p><button class="button mainmenu2" name="openDexBuilder">Dexbuilder</button></p>');
			this.$('.mainmenu .menugroup .button').each(function (i) {
				$(this).data('class', this.className);
				this.className = this.className.replace(/mainmenu\d+/, 'mainmenu' + (i + 1));
			});
		},
		openDexBuilder: function () {
			app.joinRoom('dexbuilder', window.DexBuilderRoom);
		}
	});

	var addRoom = window.App.prototype._addRoom;
	window.App.prototype._addRoom = function (id) {
		if (id.slice(0, 7) === 'battle-') needFormat(id.split('-')[1]);
		return addRoom.apply(this, arguments);
	};
	var updateChallenges = window.MainMenuRoom.prototype.updateChallenges;
	window.MainMenuRoom.prototype.updateChallenges = function (data) {
		$.each(data.challengesFrom || {}, function (userid, format) { needFormat(format); });
		return updateChallenges.apply(this, arguments);
	};

	function dexLink(summary) {
		return 'dex-' + toID(summary.name) + (/^gen\d$/.test(summary.id) ? '' : '-' + summary.id.slice(1)) +
			(summary.visibility === 'private' && summary.password ? '-' + summary.password + 'pw' : '');
	}

	function dexidOf(target) {
		var match = /(?:^|-)(\d+)(?:-\w+pw)?$/.exec(target);
		if (match) return 'd' + match[1];
		var official = DexViews.list.filter(function (summary) { return summary.official && toID(summary.name) === toID(target); })[0];
		return official ? official.id : target.replace(/-\w+pw$/, '');
	}

	function dexRoom(dexid) {
		return dexRooms().filter(function (room) { return room.type === 'dexview' && dexidOf(room.id.slice(4)) === dexid; })[0];
	}

	function openDexPage(app, target, side) {
		var dexid = dexidOf(target);
		var room = dexRoom(dexid);
		if (room) return app.focusRoom(room.id);
		var summary = DexViews.known[dexid] || DexViews.list.filter(function (other) { return other.id === dexid; })[0];
		app.joinRoom(summary ? dexLink(summary) : 'dex-' + target, side ? window.DexSideViewRoom : window.DexViewRoom);
	}

	function dexRooms() {
		return _.filter(app.rooms, function (room) { return room instanceof window.DexBuilderRoom; });
	}

	var renderRoomTab = Topbar.prototype.renderRoomTab;
	Topbar.prototype.renderRoomTab = function (room) {
		if (!room || !(room instanceof window.DexBuilderRoom)) return renderRoomTab.apply(this, arguments);
		var icon = room.type !== 'dexview' ? 'folder-open-o' : room.dexEditable ? 'pencil-square-o' : 'book';
		return '<li><a class="roomtab button closable' + (app.curRoom === room || app.curSideRoom === room ? ' cur' : '') + '" href="' + app.root + room.id + '"' + (room.type === 'dexview' ? ' draggable="true"' : '') + '><i class="fa fa-' + icon + '"></i> <span>' + BattleLog.escapeHTML(room.title) + '</span></a>' +
			'<button class="closebutton" name="closeRoom" value="' + room.id + '" aria-label="Close"><i class="fa fa-times-circle"></i></button></li>';
	};

	var initializeFormats = FormatPopup.prototype.initialize;
	FormatPopup.prototype.initialize = function (data) {
		var popup = this;
		initializeFormats.apply(this, arguments);
		this.$('input[name=search]').attr('type', 'search');
		if (!DexViews.tools) {
			$.each(BattleFormats, function (id, format) {
				if (format.section && !(format.section in popup.open)) popup.open[format.section] = format.open !== false;
			});
			this.update();
			return;
		}
		if (data.dexid) return;
		needHome().then(function (home) {
			if (popup.popularFormats !== home.formats) popup.update();
		}, function () {});
	};
	FormatPopup.prototype.events['input input[name=search]'] = 'updateSearch';

	function remoteFormats(popup) {
		var query = toID(popup.search);
		var found = query && popup.found && popup.found.query === query ? popup.found.formats : [];
		return found.concat(DexViews.home ? DexViews.home.formats : []);
	}

	function remoteFormat(popup, id) {
		return remoteFormats(popup).filter(function (each) { return each.id === id; })[0];
	}

	function displayedFormat(popup, id) {
		if (window.BattleFormats[id]) return popup.shouldDisplayFormat(BattleFormats[id]);
		var format = remoteFormat(popup, id);
		if (!format || !format.dexid) return false;
		if (popup.selectType === 'search') return !!format.ladder;
		if (popup.selectType === 'teambuilder') return format.name.slice(-11) !== 'Custom Game';
		return true;
	}

	function formatRowHTML(popup, id, name) {
		var starred = popup.starred[id];
		return '<li><button name="selectFormat" value="' + BattleLog.escapeHTML(id) + '" class="option' + (popup.data.format === id ? ' cur' : '') + '">' + BattleLog.escapeHTML(name) +
			'<i class="fa fa-star' + (starred ? '" style="float: right; color: #FFD700; text-shadow: 0 0 1px #000;' : ' subtle" style="float: right;') + '"></i></button></li>';
	}

	function formatRoom(popup, whole) {
		var el = popup.el;
		var width = $(window).width();
		var height = $(window).height();
		if (whole) return [width - 50, Math.max(120, height - 70)];
		if ($.contains(document.documentElement, el)) {
			if (!popup.home) popup.home = { top: el.style.top, bottom: el.style.bottom, left: el.style.left, right: el.style.right };
			$(el).css(popup.home);
			var rect = el.getBoundingClientRect();
			return [(el.style.right ? rect.right : width - rect.left) - 40, Math.max(120, (el.style.bottom ? rect.bottom : height - rect.top) - 60)];
		}
		var offset = popup.sourceEl.offset();
		return [width - 50, Math.max(120, Math.max(height - offset.top - popup.sourceEl.outerHeight(), offset.top) - 60)];
	}

	function formatColumns(room, lines) {
		var columns = Math.ceil(lines / Math.max(5, Math.floor((room[1] - 20) / 21)));
		return Math.max(1, Math.min(columns, Math.floor(room[0] / 214)));
	}

	var updateFormats = FormatPopup.prototype.update;
	FormatPopup.prototype.update = function () {
		updateFormats.apply(this, arguments);
		var rect = this.el.getBoundingClientRect();
		var width = $(window).width();
		var height = $(window).height();
		if (rect.bottom > height - 5 || rect.top < 0) this.$el.css({ top: Math.max(0, height - rect.height - 5), bottom: 'auto' });
		if (rect.right > width - 5 || rect.left < 0) this.$el.css({ left: Math.max(0, width - rect.width - 10), right: 'auto' });
	};

	var renderFormats = FormatPopup.prototype.renderFormats;
	FormatPopup.prototype.renderFormats = function () {
		if (!DexViews.tools) return renderFormats.apply(this, arguments);
		var popup = this;
		var query = toID(this.search);
		var buf = '';
		var lines = 0;
		var shown = {};
		this.popularFormats = DexViews.home && DexViews.home.formats;
		var section = function (name, rows) {
			if (!rows.length) return;
			buf += '<li class="formatsection"><strong style="color: #579">' + BattleLog.escapeHTML(name) + '</strong></li>';
			$.each(rows, function (i, row) {
				buf += formatRowHTML(popup, row[0], row[1]);
				lines += row[1].length > FORMAT_LINE_LENGTH ? 2 : 1;
			});
			lines += 1.5;
		};
		var named = function (ids, limit) {
			var rows = [];
			$.each(ids, function (i, id) {
				if (shown[id] || rows.length >= limit || !displayedFormat(popup, id)) return;
				shown[id] = 1;
				rows.push([id, (BattleFormats[id] || remoteFormat(popup, id)).name]);
			});
			return rows;
		};
		if (query || this.data.dexid) {
			var groups = [];
			var keyed = {};
			var group = function (key, name, order) {
				if (!keyed[key]) groups.push(keyed[key] = { name: name, order: order, rows: [] });
				return keyed[key].rows;
			};
			for (var id in BattleFormats) {
				var format = BattleFormats[id];
				if (!this.shouldDisplayFormat(format) || query && !format.id.includes(query)) continue;
				var summary = formatDex(id);
				var gen = !summary && /^gen(\d)/.exec(id);
				shown[id] = 1;
				var rows = summary ? group(summary.id, summary.name, 0) : !gen ? group('', 'Other', 200) :
					this.data.dexid && format.section ? group('section-' + format.section, format.section, 100) : group('gen' + gen[1], 'Gen ' + gen[1], 100 - gen[1]);
				rows.push([id, format.name]);
			}
			$.each(popup.data.dexid ? [] : remoteFormats(this), function (i, found) {
				if (shown[found.id] || !found.id.includes(query) || !displayedFormat(popup, found.id)) return;
				shown[found.id] = 1;
				group(found.dexid, found.dex, 1).push([found.id, found.name]);
			});
			groups.sort(function (a, b) { return a.order - b.order; });
			$.each(groups, function (i, each) { section(each.name, each.rows); });
		} else {
			if (this.selectType === 'watch') {
				buf += '<li><button name="selectFormat" value="" class="option' + (this.data.format === '' ? ' cur' : '') + '">(All formats)</button></li>';
				lines++;
			}
			section("Starred", named(Object.keys(this.starred), Infinity));
			section("Recent", named(Storage.prefs('recentformats') || [], Infinity));
			var popular = (this.popularFormats || []).map(function (each) { return each.id; }).concat(['gen9randombattle']);
			$.each(DexViews.list, function (i, each) {
				if (each.official && each.formats.length) popular.push(each.formats[0].id);
			});
			section("Popular", named(popular, MAX_POPULAR_FORMATS));
			buf += '<li class="formatmore"><button name="findFormats" class="option">Find more formats</button></li>';
			lines += 1.5;
		}
		if (!lines) return '<ul class="popupmenu"><em>No formats found</em></ul>';
		var room = formatRoom(this);
		var columns = formatColumns(room, lines);
		if (columns * Math.floor((room[1] - 20) / 21) < lines) {
			room = formatRoom(this, true);
			columns = formatColumns(room, lines);
		}
		var scroll = columns * Math.floor((room[1] - 20) / 21) < lines ? ' style="max-height:' + room[1] + 'px;overflow-y:scroll"' : '';
		return '<div' + scroll + '><ul class="popupmenu formatcolumns" style="column-count:' + columns + ';width:' + (columns * 214 - 5) + 'px">' + buf + '</ul></div>';
	};

	FormatPopup.prototype.findFormats = function () {
		this.close();
		findFormats();
	};

	var updateStar = FormatPopup.prototype.updateStar;
	FormatPopup.prototype.updateStar = function (ev) {
		var popup = this;
		var found = remoteFormat(this, $(ev.target).parent().attr('value'));
		updateStar.apply(this, arguments);
		if (found) withDex(found.dexid, function () { popup.update(); });
	};

	var updateSearch = FormatPopup.prototype.updateSearch;
	FormatPopup.prototype.updateSearch = function () {
		updateSearch.apply(this, arguments);
		var popup = this;
		var query = toID(this.search);
		clearTimeout(this.findTimer);
		if (!query || !DexViews.tools || this.data.dexid || this.found && this.found.query === query) return;
		this.findTimer = setTimeout(function () {
			request('dexformatsearch', query).then(function (data) {
				if (toID(popup.search) !== query) return;
				popup.found = { query: query, formats: data.formats };
				popup.update();
			}, function () {});
		}, 300);
	};

	var selectFormat = FormatPopup.prototype.selectFormat;
	FormatPopup.prototype.selectFormat = function (format) {
		var popup = this;
		var args = arguments;
		var found = !BattleFormats[format] && remoteFormat(this, format);
		withDex(found && found.dexid, function () {
			selectFormat.apply(popup, args);
		});
	};

	function ladderSearchesHTML() {
		var buf = '';
		for (var formatid in ladderQueue) {
			var format = BattleFormats[formatid] ? BattleFormats[formatid].name : formatid;
			buf += '<p style="font-size: 7pt;"><b style="' + BattleLog.hashColor(format) + ';text-shadow: 1px 1px black;">' + BattleLog.escapeHTML(format.replace(/^\[[^\]]*\] /, '')) + ':</b> ' + ladderQueue[formatid] + '</p>';
		}
		return buf;
	}

	var queueInitialize = FormatPopup.prototype.initialize;
	FormatPopup.prototype.initialize = function () {
		queueInitialize.apply(this, arguments);
		if (this.selectType !== 'search') return;
		this.listenTo(app, 'response:ladderqueue', this.update);
		app.send('/cmd ladderqueue');
	};

	var queueFormats = FormatPopup.prototype.renderFormats;
	FormatPopup.prototype.renderFormats = function () {
		var html = queueFormats.apply(this, arguments);
		if (this.selectType !== 'search' || $.isEmptyObject(ladderQueue)) return html;
		var total = 0;
		for (var formatid in ladderQueue) total += ladderQueue[formatid];
		var $formats = $('<div></div>').html(html);
		$formats.find('button[name=selectFormat]').each(function () {
			var count = ladderQueue[this.value];
			if (count) $(this).css({ background: 'hsl(120,' + Math.round(100 * count / total) + '%,30%)', color: '#FFF' });
		});
		return $formats.html();
	};

	var userListInitialize = window.UserList.prototype.initialize;
	var userListConstruct = window.UserList.prototype.construct;
	var userListComparator = window.UserList.prototype.elemComparator;
	_.extend(window.UserList.prototype, {
		initialize: function () {
			userListInitialize.apply(this, arguments);
			if (this.room.id === 'lobby') app.send('/cmd ladderqueue');
		},
		construct: function () {
			userListConstruct.apply(this, arguments);
			if (this.room.id !== 'lobby') return;
			this.$('#lobby-userlist-users').after('<li id="lobby-userlist-queue" style="background: rgba(0, 0, 0, 0.45);height: unset;padding: 2px;">' + ladderSearchesHTML() + '</li>');
		},
		elemComparator: function (elem) {
			if (elem.id === this.room.id + '-userlist-queue') return -1;
			return userListComparator.apply(this, arguments);
		}
	});

	var tryJoinRoom = window.App.prototype.tryJoinRoom;
	window.App.prototype.tryJoinRoom = function (id) {
		if (id === 'dexbuilder') {
			return this.joinRoom(id, window.DexBuilderRoom);
		}
		if (!id || !id.startsWith('dex-')) return tryJoinRoom.apply(this, arguments);
		openDexPage(this, id.slice(4));
	};

	var dispatchFragment = window.App.prototype.dispatchFragment;
	window.App.prototype.dispatchFragment = function (fragment) {
		var roomid = toRoomid(fragment || '');
		if (!roomid.startsWith('dex-')) return dispatchFragment.apply(this, arguments);
		openDexPage(this, roomid.slice(4));
	};

	var DexConfirmPopup = Popup.extend({
		type: 'semimodal',
		initialize: function (data) {
			this.callback = data.callback;
			this.$el.html('<form><p>' + data.message + '</p><p class="buttonbar"><button type="submit" class="button"><strong>' + data.button + '</strong></button> ' +
				'<button type="button" name="close" class="button autofocus">Cancel</button></p></form>');
		},
		submit: function () {
			this.close();
			this.callback();
		}
	});

	function canonical(value) {
		if (value === undefined || value === null || value === '' || value === false) return '';
		if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
		if (typeof value !== 'object') return String(value);
		var keys = Object.keys(value).sort().filter(function (key) { return canonical(value[key]); });
		return keys.length ? '{' + keys.map(function (key) { return key + ':' + canonical(value[key]); }).join(',') + '}' : '';
	}

	function changedValue(value, original) {
		return canonical(value) !== canonical(original);
	}

	DexViews.ui = {
		request: request, ladderFormat: ladderFormat, challengeFormat: challengeFormat, buildFormat: buildFormat, compareFormats: compareFormats, openDexPage: openDexPage, DexConfirmPopup: DexConfirmPopup,
		dexSearchPane: dexSearchPane, dexCard: dexCard, canEdit: canEdit, viewSearch: viewSearch, panelSearch: panelSearch, rowClasses: rowClasses, selectable: selectable,
		EFFECT_KINDS: EFFECT_KINDS, ENTRY_TABLES: ENTRY_TABLES, GETTERS: GETTERS, dexEntryResults: dexEntryResults, chartHTML: chartHTML, chartRowHTML: chartRowHTML, sentenceRowHTML: sentenceRowHTML,
		dropEmptyHeaders: dropEmptyHeaders, shownInDex: shownInDex, learnRows: learnRows, showSaveProblems: showSaveProblems, listDexes: listDexes, dexLink: dexLink, dexidOf: dexidOf, dexRoom: dexRoom, setTierStyle: setTierStyle, searchView: searchView, tierHeader: tierHeader, changedValue: changedValue
	};

})(window.jQuery);
