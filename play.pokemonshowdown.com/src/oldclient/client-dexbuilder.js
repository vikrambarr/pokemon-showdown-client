(function ($) {

	var DexViews = window.DexViews;
	var DexConfirmPopup = DexViews.ui.DexConfirmPopup;
	var TAB_ICONS = { Pokedex: 'paw', Moves: 'bolt', Abilities: 'star', Items: 'shopping-bag', TypeChart: 'th' };
	var SINGLES_TIERS = ['AG', 'Uber', '(Uber)', 'OU', '(OU)', 'UUBL', 'UU', 'RUBL', 'RU', 'NUBL', 'NU', '(NU)', 'PUBL', 'PU', '(PU)', 'ZUBL', 'ZU', 'NFE', 'LC', 'Illegal', 'Unreleased'];
	var DOUBLES_TIERS = ['DUber', '(DUber)', 'DOU', 'DBL', '(DOU)', 'DUU', '(DUU)', 'NFE', 'LC', 'Illegal', 'Unreleased'];
	var TIER_STYLES = [['singles', "Singles", 'tier'], ['natdex', "National Dex", 'natDexTier'], ['doubles', "Doubles", 'doublesTier'], ['vgc', "VGC", ''], ['lc', "LC", 'tier'], ['dexorder', "Pok\u00E9dex order", '']];
	var TIER_COLUMNS = { singles: "Singles", natdex: "National Dex", doubles: "Doubles" };
	var EFFECT_KINDS = DexViews.ui.EFFECT_KINDS;

	var GAME_WORLDS = [];
	for (var gen = 9; gen >= 1; gen--) {
		GAME_WORLDS.push(['gen' + gen, "Gen " + gen]);
	}

	function baseValue(summary) {
		return summary.parents.length ? summary.parents.join('+') : summary.mod;
	}

	function optionHTML(value, label, current) {
		return '<option value="' + BattleLog.escapeHTML(value) + '"' + (value === current ? ' selected' : '') + '>' + BattleLog.escapeHTML(label) + '</option>';
	}

	function worldOptions(current, exceptid, unofficial) {
		var group = function (label, list) {
			if (!list.length) return '';
			return '<optgroup label="' + label + '">' + list.map(function (dex) {
				return { id: dex.id, label: '[Gen ' + DexViews.genOf(dex.mod) + '] ' + dex.name };
			}).sort(function (a, b) {
				return a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' });
			}).map(function (dex) {
				return optionHTML(dex.id, dex.label, current);
			}).join('') + '</optgroup>';
		};
		var others = DexViews.list.filter(function (dex) { return dex.id !== exceptid; });
		var buf = '<optgroup label="Games">';
		GAME_WORLDS.forEach(function (world) { buf += optionHTML(world[0], world[1], current); });
		buf += '</optgroup>' + group("Official dexes", others.filter(function (dex) { return dex.official; }));
		return buf + (unofficial ? group("Dexes", others.filter(function (dex) { return !dex.official; })) : '');
	}

	function baseOptions(summary) {
		var current = summary ? baseValue(summary) : 'gen9';
		var buf = worldOptions(current, summary && summary.id, true);
		return buf.indexOf(' selected>') < 0 ? optionHTML(current, summary.base, current) + buf : buf;
	}

	function menuSectionHTML(title, rows) {
		return '<p></p><details open><summary><strong style="color: #579">' + title + '</strong></summary>' + rows + '</details>';
	}

	function worldList(exceptid) {
		var dexes = DexViews.list.filter(function (dex) { return dex.id !== exceptid; }).map(function (dex) {
			return { value: dex.id, label: '[Gen ' + DexViews.genOf(dex.mod) + '] ' + dex.name, official: dex.official };
		}).sort(function (a, b) {
			return a.label.localeCompare(b.label, undefined, { numeric: true, sensitivity: 'base' });
		});
		var games = GAME_WORLDS.map(function (world) { return { value: world[0], label: world[1] }; });
		return [
			["Games", games],
			["Official dexes", dexes.filter(function (dex) { return dex.official; })],
			["Dexes", dexes.filter(function (dex) { return !dex.official; })]
		];
	}

	function searchWorlds(exceptid) {
		return function (query) {
			return DexViews.ui.request('dexsearch', $.trim(query)).then(function (data) {
				return data.dexes.filter(function (dex) {
					return dex.id !== exceptid && !DexViews.list.some(function (other) { return other.id === dex.id; });
				}).map(function (dex) {
					return { value: dex.id, label: '[Gen ' + DexViews.genOf(dex.mod) + '] ' + dex.name, summary: dex };
				});
			});
		};
	}

	function worldLabel(summary) {
		var current = baseValue(summary);
		var found = null;
		worldList(summary.id).forEach(function (section) {
			section[1].forEach(function (world) { if (world.value === current) found = world.label; });
		});
		return found || summary.base;
	}

	var DexPickPopup = Popup.extend({
		events: {
			'input input[name=picksearch]': 'searchPicks'
		},
		initialize: function (data) {
			this.data = data;
			this.query = '';
			this.$el.html('<p><ul class="popupmenu"><li><input name="picksearch" class="textbox" placeholder="Search" autocomplete="off" /></li></ul></p>' +
				'<div class="dexpickoptions"></div><div style="clear:left"></div><p></p>');
			this.render();
			this.$('input[name=picksearch]').focus();
		},
		render: function () {
			var query = toID(this.query);
			var current = this.data.current;
			var buf = this.data.sections.map(function (section, i) {
				var rows = section[1].map(function (option, j) {
					if (query && toID(option.label).indexOf(query) < 0) return '';
					return '<li><button class="option' + (option.value === current ? ' cur' : '') + '" name="pickOption" value="' + i + ',' + j + '">' +
						BattleLog.escapeHTML(option.label) + '</button></li>';
				}).join('');
				return rows && section[0] ? menuSectionHTML(section[0], rows) : rows;
			}).join('');
			var found = (this.found || []).map(function (option, j) {
				return '<li><button class="option" name="pickOption" value="found,' + j + '">' + BattleLog.escapeHTML(option.label) + '</button></li>';
			}).join('');
			if (found) buf += menuSectionHTML("Other dexes", found);
			this.$('.dexpickoptions').html('<ul class="popupmenu dexpicklist">' + (buf || '<em>Nothing found</em>') + '</ul>');
		},
		searchPicks: function (e) {
			var self = this;
			var query = this.query = e.currentTarget.value;
			this.found = [];
			this.render();
			clearTimeout(this.searchTimer);
			if (!this.data.search || !toID(query)) return;
			this.searchTimer = setTimeout(function () {
				self.data.search(query).then(function (options) {
					if (self.query !== query) return;
					self.found = options;
					self.render();
				}, function () {});
			}, 200);
		},
		pickOption: function (value) {
			var at = value.split(',');
			var option = at[0] === 'found' ? this.found[at[1]] : this.data.sections[at[0]][1][at[1]];
			this.close();
			if (option.summary) DexViews.know(option.summary);
			if (option.value !== this.data.current) this.data.pick(option.value, option.label);
		}
	});

	DexViews.ui.DexPickPopup = DexPickPopup;

	function selectSections(select) {
		var sections = [];
		var loose = null;
		var options = function (list) {
			return $(list).filter('option:not(:disabled)').map(function () { return { value: this.value, label: this.textContent }; }).get();
		};
		$(select).children().each(function () {
			if (this.tagName === 'OPTGROUP') {
				loose = null;
				sections.push([BattleLog.escapeHTML(this.label), options(this.children)]);
			} else {
				if (!loose) sections.push(loose = ['', []]);
				loose[1] = loose[1].concat(options(this));
			}
		});
		return sections;
	}

	function openSelectPicker(select) {
		app.addPopup(DexPickPopup, {
			sourceEl: select,
			sourcePopup: app.popups.filter(function (popup) { return $.contains(popup.el, select); })[0],
			sections: selectSections(select),
			current: select.value,
			search: select.name === 'base' && searchWorlds(''),
			pick: function (value, label) {
				if (!$(select).find('option').filter(function () { return this.value === value; }).length) $(select).append(optionHTML(value, label, ''));
				$(select).val(value).trigger('change');
			}
		});
	}

	$(document).on('mousedown touchstart', 'select.dexsearch', function (e) {
		if (e.type === 'mousedown' && e.which !== 1) return;
		e.preventDefault();
		if (e.type === 'touchstart') openSelectPicker(this);
	}).on('click', 'select.dexsearch', function () {
		openSelectPicker(this);
	});

	var DexNamePopup = Popup.extend({
		type: 'semimodal',
		initialize: function (data) {
			this.callback = data.callback;
			this.$el.html('<form class="dexcreate"><p><label class="label">Name:<br /><input type="text" class="textbox autofocus" name="name" maxlength="40" value="' + BattleLog.escapeHTML(data.value || '') + '" /></label></p>' + (data.fields || '') +
				'<p class="buttonbar"><button type="submit" class="button"><strong>Create</strong></button> <button type="button" name="close" class="button">Cancel</button></p></form>');
			var input = this.$('input[name=name]')[0];
			if (data.value) setTimeout(function () { input.setSelectionRange(input.value.length, input.value.length); });
		},
		submit: function (data) {
			var name = $.trim(data.name);
			if (!name) return;
			this.close();
			this.callback(name, data);
		}
	});

	DexViews.ui.DexNamePopup = DexNamePopup;

	var DexSettingsPopup = Popup.extend({
		width: 340,
		events: {
			'change input[name=name]': 'saveDexName',
			'change input[name=private]': 'saveDexPrivate',
			'input textarea[name=description]': 'queueDexDescription',
			'change textarea[name=description]': 'saveDexDescription',
			'submit form': 'submitForm',
			'click .username': 'clickUsername'
		},
		initialize: function (data) {
			this.room = data.room;
			this.room.settingsPopup = this;
			this.$el.css('max-width', this.width);
			var summary = this.room.curSummary;
			var locked = this.isOwner() ? '' : ' disabled';
			var buf = '<form class="dexsettings">';
			buf += '<p><label class="label">Name:<br /><input type="text" class="textbox" name="name" value="' + BattleLog.escapeHTML(summary.name) + '" size="24" maxlength="40"' + locked + ' /></label></p>';
			buf += '<p><label class="checkbox"><input type="checkbox" name="private"' + (summary.visibility === 'private' ? ' checked' : '') + locked + ' /> Private (only people with the link)</label></p>';
			buf += '<p class="dexlink">' + this.linkHTML() + '</p>';
			buf += '<p><span class="label">World:</span><span class="dexworld">' + this.worldHTML() + '</span></p>';
			buf += '<p><span class="label">Editors:</span><span class="dexeditors">' + this.editorsHTML() + '</span></p>';
			buf += '<p><label class="label">Description:<br /><textarea class="textbox" name="description" rows="4" maxlength="512">' +
				BattleLog.escapeHTML(summary.description || '') + '</textarea></label></p></form>';
			buf += '<div class="dexrest">' + this.dexRestHTML() + '</div>';
			this.$el.html(buf);
		},
		remove: function () {
			if (this.descriptionTimer) this.saveDexDescription();
			if (this.room.settingsPopup === this) this.room.settingsPopup = null;
			return Popup.prototype.remove.apply(this, arguments);
		},
		dismiss: function () {
			var index = app.popups.indexOf(this);
			if (index >= 0) app.popups.splice(index, 1);
			this.remove();
		},
		isOwner: function () {
			return toID(this.room.curSummary.owner) === app.user.get('userid');
		},
		linkHTML: function () {
			var summary = this.room.curSummary;
			if (summary.visibility !== 'private' || !summary.password) return '';
			return '<input type="text" class="textbox" readonly size="36" value="https://' + Config.routes.client + '/dex-' + summary.id + '-' + summary.password + 'pw" />';
		},
		sync: function () {
			var summary = this.room.curSummary;
			var $form = this.$('form.dexsettings');
			var $name = $form.find('input[name=name]');
			if (!$name.is(':focus')) $name.val(summary.name);
			$form.find('.dexworld').html(this.worldHTML());
			$form.find('input[name=private]').prop('checked', summary.visibility === 'private');
			$form.find('.dexlink').html(this.linkHTML());
			var $description = $form.find('textarea[name=description]');
			if (!$description.is(':focus') && !this.descriptionTimer) $description.val(summary.description || '');
			this.$('.dexeditors').html(this.editorsHTML());
			this.$('.dexrest').html(this.dexRestHTML());
			if (this.editorPopup && app.popups.indexOf(this.editorPopup) >= 0) this.editorPopup.render();
		},
		editorsHTML: function () {
			var summary = this.room.curSummary;
			return '<button type="button" class="select" name="editDexEditors"><strong style="' + BattleLog.hashColor(toID(summary.owner)) + '">' + BattleLog.escapeHTML(summary.owner) + '</strong>' +
				(summary.editors.length ? ' <small>+' + summary.editors.length + '</small>' : '') + '</button>';
		},
		dexRestHTML: function () {
			return this.isOwner() ? '<p><button class="button" name="deleteDex"><i class="fa fa-trash"></i> Delete dex</button></p>' : '';
		},
		clickUsername: function (e) {
			e.preventDefault();
			e.stopPropagation();
			app.addPopup(UserPopup, { name: $(e.currentTarget).data('name'), sourceEl: e.currentTarget, sourcePopup: this, position: 'right' });
		},
		editDex: function (edit) {
			this.room.editDex(edit);
		},
		submitForm: function (e) {
			e.preventDefault();
			this.saveDexName();
		},
		saveDexName: function () {
			var $name = this.$('form.dexsettings input[name=name]');
			var name = $.trim($name.val());
			if (!name || name === this.room.curSummary.name) return $name.val(this.room.curSummary.name);
			this.editDex({ name: name });
		},
		saveDexPrivate: function (e) {
			this.editDex({ visibility: e.currentTarget.checked ? 'private' : 'public' });
		},
		queueDexDescription: function () {
			var self = this;
			clearTimeout(this.descriptionTimer);
			this.descriptionTimer = setTimeout(function () { self.saveDexDescription(); }, 1000);
		},
		saveDexDescription: function () {
			clearTimeout(this.descriptionTimer);
			this.descriptionTimer = null;
			var description = $.trim(this.$('form.dexsettings textarea[name=description]').val());
			if (description !== (this.room.curSummary.description || '')) this.editDex({ description: description });
		},
		worldHTML: function () {
			return '<button type="button" class="select" name="pickDexWorld"' + (this.isOwner() ? '' : ' disabled') + '>' + BattleLog.escapeHTML(worldLabel(this.room.curSummary)) + '</button>';
		},
		pickDexWorld: function (value, button) {
			var self = this;
			var summary = this.room.curSummary;
			app.addPopup(DexPickPopup, {
				sourceEl: button, sourcePopup: this, current: baseValue(summary), sections: worldList(summary.id), search: searchWorlds(summary.id),
				pick: function (base, label) { self.saveDexBase(base, label, button); }
			});
		},
		saveDexBase: function (base, label, button) {
			var summary = this.room.curSummary;
			var self = this;
			app.addPopup(DexConfirmPopup, {
				message: 'Change the world of ' + BattleLog.escapeHTML(summary.name) + ' to ' + BattleLog.escapeHTML(label) + '?',
				button: "Change world",
				sourceEl: button,
				sourcePopup: this,
				callback: function () { self.editDex({ base: base }); }
			});
		},
		editDexEditors: function (value, button) {
			var self = this;
			var room = this.room;
			var userid = app.user.get('userid');
			var people = function () { return [room.curSummary.owner].concat(room.curSummary.editors).map(toID); };
			var avatars = {};
			var change = function (editors) {
				room.curSummary = $.extend({}, room.curSummary, { editors: editors });
				self.sync();
			};
			this.editorPopup = app.addPopup(DexUserPopup, {
				sourceEl: button, sourcePopup: this, dexid: room.dexid, title: "Editors", editable: this.isOwner(),
				list: function () {
					return [{ name: room.curSummary.owner, owner: true }].concat(room.curSummary.editors.map(function (name) { return { name: name }; })).map(function (person) {
						return $.extend(person, { avatar: avatars[toID(person.name)] });
					});
				},
				removable: function (editor) { return !editor.owner && (self.isOwner() || toID(editor.name) === userid); },
				exclude: function (user) { return people().indexOf(toID(user.name)) >= 0; },
				add: function (user) {
					avatars[toID(user.name)] = user.avatar;
					change(room.curSummary.editors.concat([user.name]));
					self.editDex({ editor: user.name, add: true });
				},
				remove: function (index) {
					var name = room.curSummary.editors[index - 1];
					change(room.curSummary.editors.filter(function (editor) { return editor !== name; }));
					self.editDex({ editor: name });
				}
			});
			var popup = this.editorPopup;
			DexViews.ui.request('dexeditors', room.dexid).then(function (data) {
				var names = [room.curSummary.owner].concat(room.curSummary.editors);
				$.each(data.people, function (i, person) {
					if (names[i]) avatars[toID(names[i])] = person.avatar;
				});
				if (app.popups.indexOf(popup) >= 0) popup.render();
			});
		},
		deleteDex: function () {
			var self = this;
			app.addPopup(DexConfirmPopup, {
				message: 'Delete ' + BattleLog.escapeHTML(this.room.curSummary.name) + '? This can\'t be undone. Replays of its battles keep working.',
				button: "Delete dex",
				callback: function () { self.editDex({ 'delete': true }); }
			});
		}
	});

	function mergeFields(target, fields) {
		for (var key in fields) target[key] = key === 'learnset' ? $.extend({}, target.learnset, fields.learnset) : fields[key];
		return target;
	}

	function pruneSame(fields, saved, whole) {
		for (var key in fields) {
			if (key === 'name') continue;
			var value = fields[key];
			var old = saved ? saved[key] : undefined;
			if (!whole && $.isPlainObject(value) && ['megaStone', 'boosts', 'boost'].indexOf(key) < 0) {
				pruneSame(value, $.isPlainObject(old) ? old : {});
				if ($.isEmptyObject(value)) delete fields[key];
			} else if (JSON.stringify(value === null ? undefined : value) === JSON.stringify(old === null ? undefined : old)) {
				delete fields[key];
			}
		}
	}

	function megabytes(bytes) {
		return bytes < 1024 * 1024 ? Math.ceil(bytes / 1024) + ' KB' : (bytes / 1024 / 1024).toFixed(1).replace(/\.0$/, '') + ' MB';
	}

	function storageFolderHTML(storage) {
		return '<div class="folder"><div class="text"><small>Data: ' + (storage ? megabytes(storage.data) + ' of ' + megabytes(storage.dataLimit) : '') + '</small></div></div>' +
			'<div class="folder"><div class="text"><small>Sprites: ' + (storage ? megabytes(storage.sprites) + ' of ' + megabytes(storage.spriteLimit) : '') + '</small></div></div>';
	}

	function shrinkSprite(file, kind) {
		var box = kind === 'type' ? { max: 0, width: 32, height: 14, pad: true } : kind === 'item' ? { max: 0, width: 64, height: 64, pad: true } :
			kind.slice(0, 4) === 'icon' ? { max: 0, width: 32, height: 32, pad: true, keep: [40, 30] } : { max: 192, width: 96, height: 96 };
		return new Promise(function (resolve) {
			var image = new Image();
			var url = URL.createObjectURL(file);
			image.onerror = function () {
				URL.revokeObjectURL(url);
				resolve(file);
			};
			image.onload = function () {
				URL.revokeObjectURL(url);
				var width = image.naturalWidth;
				var height = image.naturalHeight;
				if (width <= box.max && height <= box.max) return resolve(file);
				if (box.pad && width === box.width && height === box.height) return resolve(file);
				if (box.keep && width === box.keep[0] && height === box.keep[1]) return resolve(file);
				var scale = Math.min(box.width / image.naturalWidth, box.height / image.naturalHeight);
				width = Math.max(1, Math.round(width * scale));
				height = Math.max(1, Math.round(height * scale));
				var canvas = document.createElement('canvas');
				canvas.width = box.pad ? box.width : width;
				canvas.height = box.pad ? box.height : height;
				var context = canvas.getContext('2d');
				context.imageSmoothingEnabled = false;
				context.drawImage(image, Math.floor((canvas.width - width) / 2), Math.floor((canvas.height - height) / 2), width, height);
				canvas.toBlob(function (blob) { resolve(blob || file); }, 'image/png');
			};
			image.src = url;
		});
	}

	function uploadSprite(room, name, kind, file) {
		room.setSaveState('saving');
		(room.dexSummary.official && kind !== 'type' ? Promise.resolve(file) : shrinkSprite(file, kind)).then(function (shrunk) {
			file = shrunk;
			return DexViews.ui.request('dexupload', room.dexid + ', ' + name + ', ' + kind);
		}).then(function (data) {
			return new Promise(function (resolve) {
				$.ajax({ url: data.url, method: 'POST', data: file, processData: false, contentType: file.type, dataType: 'json' }).done(resolve).fail(function (xhr) {
					resolve(xhr.responseJSON || { error: "The upload didn't work." });
				});
			});
		}).then(function (result) {
			room.setSaveState(result.error ? 'failed' : 'saved');
			if (result.error) app.addPopup(Popup, { message: result.error });
			app.send('/crq dexes');
		}, function (err) {
			room.setSaveState('failed');
			app.addPopup(Popup, { message: err.message });
		});
	}

	var SPRITE_BOXES = { icon: [96, 96], item: [128, 128] };
	var MAX_CREDITS = 8;

	function missingSpriteHTML() {
		return '<span class="dexspritemissing" style="' + Object.getPrototypeOf(Dex).getPokemonIcon.call(Dex, '') + ';background-position:-6px -7px"></span>';
	}

	var creditStates = {};

	function creditKey(credit) {
		return credit.account ? 'a:' + credit.account : 'n:' + toID(credit.name);
	}

	function creditAvatarHTML(credit) {
		var title = credit.name + (credit.username && toID(credit.username) !== toID(credit.name) ? ' (' + credit.username + ')' : '');
		return '<span class="dexcreditavatar" title="' + BattleLog.escapeHTML(title) + '">' +
			(credit.avatar ? '<img src="' + BattleLog.escapeHTML(credit.avatar) + '" alt="" />' : '') + '</span>';
	}

	function loadCredits(uploadid) {
		if (!creditStates[uploadid]) {
			creditStates[uploadid] = DexViews.ui.request('dexcredits', uploadid).then(function (data) {
				return { list: data.credits[uploadid] || [], editable: !!data.editable[uploadid], account: data.account || '' };
			});
			creditStates[uploadid].catch(function () { delete creditStates[uploadid]; });
		}
		return creditStates[uploadid];
	}

	function usernameHTML(name) {
		var escaped = BattleLog.escapeHTML(name);
		return '<button type="button" class="username dexusername" data-name="' + escaped + '"><strong style="' + BattleLog.hashColor(toID(name)) + '">' + escaped + '</strong></button>';
	}

	var DexUserPopup = Popup.extend({
		events: {
			'input input[name=usersearch]': 'searchUsers'
		},
		initialize: function (data) {
			this.data = data;
			this.results = [];
			this.shown = [];
			this.query = '';
			this.$el.html('<p><ul class="popupmenu"><li class="dexusersearch"><input name="usersearch" class="textbox" placeholder="Search users" autocomplete="off" /></li></ul></p>' +
				'<ul class="popupmenu dexuseroptions" style="float:left"></ul><div style="clear:left"></div><p></p>');
			this.render();
			if (this.editable()) {
				this.search('');
				this.$('input[name=usersearch]').focus();
			}
		},
		editable: function () {
			return this.data.editable !== false;
		},
		list: function () {
			return this.data.list ? this.data.list() : [];
		},
		render: function () {
			var data = this.data;
			var list = this.list();
			var editable = this.editable();
			var full = !!data.max && list.length >= data.max;
			var section = menuSectionHTML;
			var option = function (name, value, user, action) {
				return '<li><button class="option" name="' + name + '" value="' + value + '">' + creditAvatarHTML(user) + ' ' + BattleLog.escapeHTML(user.name) +
					(action ? '<i class="fa fa-' + action + ' subtle" style="float: right;"></i>' : '') + '</button></li>';
			};
			var buf = '';
			if (data.title && list.length) {
				buf += section(data.title, list.map(function (user, i) {
					var removable = !!data.removable && data.removable(user);
					return option('removeUser', removable ? i : '', user, removable && 'times');
				}).join(''));
			}
			var taken = list.map(creditKey);
			var excluded = function (user) { return taken.indexOf(creditKey(user)) >= 0 || !!data.exclude && data.exclude(user); };
			this.shown = full || !editable ? [] : this.results.filter(function (user) { return !excluded(user); });
			var rows = this.shown.map(function (user, i) { return option('addUser', i, user, 'plus'); }).join('');
			if (data.names && editable && !full && toID(this.query) && taken.indexOf('n:' + toID(this.query)) < 0) {
				rows += option('addUser', 'name', { name: this.query }, 'plus');
			}
			if (rows) buf += section(this.query ? "Results" : "Suggestions", rows);
			this.$('.dexusersearch').toggle(editable && !full);
			this.$('.dexuseroptions').html(buf);
		},
		search: function (query) {
			var self = this;
			clearTimeout(this.searchTimer);
			this.searchTimer = setTimeout(function () {
				DexViews.ui.request('dexcreditsearch', (self.data.dexid || '') + ', ' + query).then(function (data) {
					if (query !== self.query) return;
					self.results = data.profiles;
					self.render();
				});
			}, query ? 250 : 0);
		},
		searchUsers: function (e) {
			this.query = $.trim(e.currentTarget.value).slice(0, 100);
			this.results = [];
			this.render();
			this.search(this.query);
		},
		addUser: function (value) {
			var user = value === 'name' ? { name: this.query } : this.shown[Number(value)];
			if (!user) return;
			if (this.data.closeOnPick) this.close();
			this.data.add(user, this);
			if (this.data.closeOnPick) return;
			this.$('input[name=usersearch]').val('').focus();
			this.query = '';
			this.search('');
		},
		removeUser: function (value) {
			if (value !== '') this.data.remove(Number(value), this);
		}
	});

	var DexSpritePopup = Popup.extend({
		events: {
			'change input[name=file]': 'uploadFile',
			'click .username': 'clickUsername',
			'click': 'closeCredits'
		},
		initialize: function (data) {
			this.room = data.room;
			this.kind = data.kind;
			this.name = data.name;
			var room = this.room;
			var view = room.dexView;
			var id = toID(data.name);
			var uploadid = data.kind === 'item' ? view.itemSprites[id] : (view.sprites[id] || {})[data.kind];
			var image = uploadid && view.images[uploadid];
			var box = SPRITE_BOXES[data.kind] || [192, 192];
			var inner = missingSpriteHTML();
			if (image) {
				var scale = Math.min(box[0] / image.width, box[1] / image.height);
				if (scale > 1) scale = Math.floor(scale);
				inner = '<img src="' + DexViews.imageURL(image) + '" width="' + Math.round(image.width * scale) + '" height="' + Math.round(image.height * scale) + '" alt=""' +
					(image.pixelated ? ' class="pixelated"' : '') + ' />';
			} else if (data.kind === 'item') {
				inner = '<span class="itemicon" style="' + Object.getPrototypeOf(Dex).getItemIcon.call(Dex, view.dex.items.get(data.name)) + '"></span>';
			} else {
				var standard = room.dexStandardSprite(data.kind);
				if (standard) inner = standard.html;
			}
			var buf = '<div class="dexspriteview dexspriteview-' + (SPRITE_BOXES[data.kind] ? data.kind : 'battle') + '">' + inner + '</div>';
			if (image) buf += '<div class="dexcredits" style="display:none"></div>';
			var buttons = (room.dexEditable ? '<button type="button" class="button" name="pickSprite" title="Upload"><i class="fa fa-upload"></i></button>' : '') +
				(image ? '<button type="button" class="button" name="editCredits" title="Credits" style="display:none"><i class="fa fa-user-plus"></i></button>' : '') +
				(image && room.dexEditable ? '<button type="button" class="button" name="clearSprite" title="Remove"><i class="fa fa-trash"></i></button>' : '');
			if (buttons) buf += '<div class="dexspritebuttons">' + buttons + '</div>';
			if (room.dexEditable) buf += '<input type="file" name="file" accept="image/png,image/gif" style="display:none" />';
			this.$el.addClass('dexspritepopup').html(buf);
			var chart = room.$('.dexmonpage .teamchart .setchart')[0];
			if (chart) this.$el.css('background-color', getComputedStyle(chart).backgroundColor);
			this.uploadid = image ? uploadid : null;
			if (image) loadCredits(uploadid).then(this.renderCredits.bind(this));
		},
		renderCredits: function (state) {
			this.$('.dexcredits').html(state.list.map(function (credit) {
				return credit.account ? usernameHTML(credit.name) : '<span>' + BattleLog.escapeHTML(credit.name) + '</span>';
			}).join(', ')).toggle(!!state.list.length);
			this.$('button[name=editCredits]').toggle(state.editable || state.list.some(function (credit) { return !!credit.account && credit.account === state.account; }));
		},
		clickUsername: function (e) {
			e.preventDefault();
			e.stopImmediatePropagation();
			this.closeCredits();
			app.addPopup(UserPopup, { name: $(e.currentTarget).data('name'), sourceEl: e.currentTarget, sourcePopup: this });
		},
		closeCredits: function () {
			while (app.popups.length && app.popups[app.popups.length - 1] !== this) app.popups.pop().remove();
		},
		editCredits: function (value, button) {
			var self = this;
			var uploadid = this.uploadid;
			loadCredits(uploadid).then(function (state) {
				var save = function (list, popup) {
					var input = list.map(function (credit) { return credit.account ? { account: credit.account } : { name: credit.name }; });
					DexViews.ui.request('dexsetcredits', uploadid + ', ' + JSON.stringify({ credits: input })).then(function (data) {
						state.list = data.credits;
						creditStates[uploadid] = Promise.resolve(state);
						popup.render();
						self.renderCredits(state);
					}, function (err) {
						app.addPopup(Popup, { message: err.message });
					});
				};
				app.addPopup(DexUserPopup, {
					sourceEl: button, sourcePopup: self, dexid: self.room.dexid, title: "Credits", names: true, max: MAX_CREDITS, editable: state.editable,
					list: function () { return state.list; },
					removable: function (credit) { return state.editable || !!credit.account && credit.account === state.account; },
					add: function (credit, popup) { save(state.list.concat([credit]), popup); },
					remove: function (index, popup) { save(state.list.filter(function (credit, i) { return i !== index; }), popup); }
				});
			});
		},
		pickSprite: function () {
			this.$('input[name=file]').click();
		},
		uploadFile: function () {
			var file = this.$('input[name=file]')[0].files[0];
			if (!file) return;
			this.close();
			uploadSprite(this.room, this.name, this.kind, file);
		},
		clearSprite: function () {
			this.close();
			this.room.editDex({ sprite: { name: this.name, kind: this.kind, image: null } });
		}
	});

	DexViews.ui.DexSpritePopup = DexSpritePopup;
	DexViews.ui.DexUserPopup = DexUserPopup;
	DexViews.ui.usernameHTML = usernameHTML;
	DexViews.ui.missingSpriteHTML = missingSpriteHTML;

	var SOURCED = { pokemon: 1, move: 1, ability: 1, item: 1 };

	function speciesIds(view, name) {
		var species = view.dex.species.get(name);
		var formes = species.baseSpecies === species.name ? [species.name].concat(species.otherFormes || []) : [species.name];
		var entries = DexViews.entries[view.dexid];
		return formes.map(toID).filter(function (id) {
			return view.dex.species.get(id).exists && (id === species.id || view.species[id] || !entries || entries.world[id]);
		});
	}

	function namesHTML(names, noun) {
		return names.length > 12 ? names.length + ' ' + noun : BattleLog.escapeHTML(names.join(', '));
	}

	var DexTierPopup = Popup.extend({
		initialize: function (data) {
			this.room = data.room;
			this.names = data.species;
			var room = this.room;
			var style = room.tierActiveStyle;
			var typedSearch = room.tierSearch.engine.typedSearch;
			var dex = room.dexView.dex;
			var current = this.names.length === 1 ? typedSearch.getTier(dex.species.get(this.names[0])) : '';
			var base = '';
			if (room.tierDetails && this.names.length === 1) {
				var overrides = typedSearch.tierOverrides;
				typedSearch.tierOverrides = room.tierBaseOverrides;
				base = typedSearch.getTier(dex.species.get(this.names[0]));
				typedSearch.tierOverrides = overrides;
			}
			var buf = '<p><strong>' + (this.names.length === 1 ? BattleLog.escapeHTML(this.names[0]) : this.names.length + ' Pok&eacute;mon') + '</strong></p><div class="dextierbuttons">';
			buf += (style === 'doubles' ? DOUBLES_TIERS : SINGLES_TIERS).map(function (tier) {
				return '<button class="button' + (tier === current ? ' cur' : '') + '" name="pickTier" value="' + BattleLog.escapeHTML(tier) + '">' +
					BattleLog.escapeHTML(DexViews.ui.tierHeader(tier)) + (tier === base ? ' <small>(All formats)</small>' : '') + '</button>';
			}).join('') + '</div>';
			if (room.tierDetails) buf += '<p><button class="button" name="pickTier" value="">Use the All formats tier</button></p>';
			this.$el.html(buf);
		},
		pickTier: function (tier) {
			this.close();
			this.room.saveDexTiers(this.names, tier || null);
		}
	});

	function confirmTypeEdit(room, name, message, button, edit) {
		var id = toID(name);
		var entries = DexViews.entries[room.dexid];
		var own = entries && entries.types[id];
		var save = function () {
			if (room.dexDraft) delete room.dexDraft.effects['TypeChart:' + id];
			room.applyDexDraft();
			if (!edit.deletetype || own) room.editDex(edit);
			if (room.$('.dextypechart').length) room.refreshDexTypes();
		};
		if (!message) return save();
		app.addPopup(DexConfirmPopup, { message: message, button: button, callback: save });
	}

	var DexTypePopup = Popup.extend({
		events: {
			'change input[name=file]': 'uploadFile'
		},
		initialize: function (data) {
			this.room = data.room;
			this.name = data.name;
			var room = this.room;
			var id = toID(data.name);
			var image = DexViews.typeSprite(room.dexView, id);
			var buf = '<div class="dexspriteview dexspriteview-type">' + Dex.getTypeIcon(data.name) + '</div><div class="dexspritebuttons">' +
				'<button type="button" class="button" name="pickSprite" title="Upload"><i class="fa fa-upload"></i></button>' +
				(image ? '<button type="button" class="button" name="clearSprite" title="Remove"><i class="fa fa-trash"></i></button>' : '') +
				'</div><input type="file" name="file" accept="image/png,image/gif" style="display:none" />';
			this.$el.addClass('dexspritepopup').html(buf);
		},
		pickSprite: DexSpritePopup.prototype.pickSprite,
		uploadFile: function () {
			var file = this.$('input[name=file]')[0].files[0];
			if (!file) return;
			this.close();
			uploadSprite(this.room, this.name, 'type', file);
		},
		clearSprite: function () {
			this.close();
			this.room.editDex({ sprite: { name: this.name, kind: 'type', image: null } });
		}
	});

	var DexUnsavedPopup = Popup.extend({
		type: 'semimodal',
		initialize: function (data) {
			this.room = data.room;
			this.callback = data.callback;
			this.$el.html('<p>You have unsaved changes.</p>' +
				'<p class="buttonbar"><button type="button" class="button" name="saveChanges"><strong>Save</strong></button> ' +
				'<button type="button" class="button" name="discardChanges">Discard</button> <button type="button" name="close" class="button">Cancel</button></p>');
		},
		saveChanges: function () {
			this.close();
			this.room.dexLeaving = this.callback;
			this.room.saveDexDraft();
		},
		discardChanges: function () {
			this.close();
			this.room.dexDraft = null;
			this.room.applyDexDraft();
			this.callback();
		}
	});

	var DexCopyPopup = Popup.extend({
		type: 'semimodal',
		initialize: function (data) {
			this.callback = data.callback;
			this.$el.html('<p>Should what you add from ' + BattleLog.escapeHTML(data.source) + ' follow changes made there, keeping your own edits on top, or be static copies that never change?</p>' +
				'<p class="buttonbar"><button type="button" class="button" name="pickCopy" value="follow"><strong>Follow changes</strong></button> ' +
				'<button type="button" class="button" name="pickCopy" value="static">Static copies</button> <button type="button" name="close" class="button">Cancel</button></p>');
		},
		pickCopy: function (value) {
			this.close();
			this.callback(value === 'static');
		}
	});

	window.DexBuilderRoom = window.Room.extend({
		type: 'dexbuilder',
		title: 'Dexbuilder',
		events: {
			'click .selectFolder': 'selectFolder',
			'input input[name=dexsearch]': 'updateDexSearch',
			'submit form.dexsearch': 'submitDexSearch',
			'click a[data-dex]': 'clickDex',
			'input input[name=pokemonsearch]': 'searchPokemon',
			'keydown input[name=pokemonsearch]': 'searchPokemonKey',
			'click .dexpokemon a[data-entry]': 'clickDexEntry',
			'click .dextabempty a[data-entry]': 'clickDexEntry',
			'input input[name=tiersearch]': 'searchDexTiers',
			'change select[name=tierstyle]': 'changeTierStyle',
			'click .dextierpage a[data-entry]': 'clickDexTierEntry',
			'change select[name=dexsource]': 'changeDexSource',
			'click .dextypeedit td[data-defender]': 'cycleDexTypeMatchup',
			'click .dextypeedit th[data-type]': 'openDexType'
		},
		initialize: function () {
			this.$el.addClass('ps-room-light').addClass('scrollable');
			this.update();
		},
		focus: function (e) {
			if (!e && DexViews.listening) app.send('/crq dexes');
		},
		loadDexStorage: function () {
			var room = this;
			if (!app.user.get('registered')) return;
			DexViews.ui.request('dexstorage', '').then(function (storage) {
				room.dexStorage = storage;
				room.updateFolderList();
			}, function () {});
		},
		update: function () {
			if (!this.$('.folderpane').length) {
				this.$el.html('<div class="folderpane"></div><div class="teampane"></div>');
				this.$('.teampane').on('scroll', this.updateDexScroll.bind(this));
			}
			var userid = app.user.get('userid');
			var dexes = DexViews.list.filter(DexViews.ui.canEdit);
			var official = dexes.filter(function (summary) { return summary.official; });
			var slots = dexes.filter(function (summary) { return !summary.official && toID(summary.owner) === userid; });
			var shared = dexes.filter(function (summary) { return !summary.official && toID(summary.owner) !== userid; });
			this.folderLists = { slots: slots, shared: shared, official: official };
			this.updateFolderList();
			var storageKey = JSON.stringify([userid, slots.map(function (summary) { return summary.hash; })]);
			if (storageKey !== this.dexStorageKey) {
				this.dexStorageKey = storageKey;
				this.loadDexStorage();
			}
			if (!this.$('.dexresults').length) this.$('.teampane').html(this.dexSearchHTML());
			this.updateDexSearch();
		},
		updateFolderList: function () {
			var slots = this.folderLists.slots;
			var shared = this.folderLists.shared;
			var official = this.folderLists.official;
			var buf = '<div class="folderlist"><div class="folderlistbefore"></div>';
			buf += '<div class="folder"><h3>Dexes</h3></div>';
			for (var i = 0; i < slots.length; i++) buf += this.folderHTML(slots[i]);
			buf += '<div class="folder"><div class="selectFolder" data-value="+"><i class="fa fa-plus"></i><em>(new dex)</em></div></div>';
			buf += '<div class="foldersep"></div><div class="folder"><h3>Storage</h3></div>' + storageFolderHTML(this.dexStorage);
			if (shared.length) buf += '<div class="foldersep"></div><div class="folder"><h3>Shared with you</h3></div>';
			for (var i = 0; i < shared.length; i++) buf += this.folderHTML(shared[i]);
			if (official.length) buf += '<div class="foldersep"></div><div class="folder"><h3>Official</h3></div>';
			for (var i = 0; i < official.length; i++) buf += this.folderHTML(official[i]);
			buf += '<div class="folderlistafter"></div></div>';
			this.$('.folderpane').html(buf);
		},
		folderHTML: function (summary) {
			return '<div class="folder"><div class="selectFolder" data-value="' + BattleLog.escapeHTML(summary.id) + '"><i class="fa fa-folder"></i>' +
				BattleLog.escapeHTML(summary.name) + '</div></div>';
		},
		updateTeamList: function (summary) {
			var sameDex = this.curSummary && this.curSummary.id === summary.id && this.$('.dexheading').length;
			this.curSummary = summary;
			if (!sameDex) this.resetDexDraft();
			if (this.settingsPopup) {
				if (sameDex) this.settingsPopup.sync();
				else this.settingsPopup.dismiss();
			}
			if (sameDex) {
				this.$('.dexheading').html(this.dexHeadingHTML());
				if (this.dexKey(summary) !== this.dexKey(this.dexSummary)) this.loadDex(summary);
				else this.settleDexSave();
				return;
			}
			this.saveState = '';
			this.showDex(summary, true, '<div class="pad dexhomebar"><button name="openDexList" class="button"><i class="fa fa-chevron-left"></i> List</button> ' +
				'<span class="dexheading">' + this.dexHeadingHTML() + '</span> <button name="openDexSettings" class="button"><i class="fa fa-cog"></i> Settings</button></div>');
		},
		showDex: function (summary, editable, buf) {
			this.$el.removeClass('dexsubpage');
			this.dexid = summary.id;
			this.dexSummary = summary;
			this.dexTab = '';
			this.dexView = null;
			this.dexSearch = null;
			this.dexSpecies = null;
			this.dexEffect = null;
			this.dexFormat = '';
			this.dexFormatId = '';
			this.dexEditable = editable;
			buf += '<div class="dexpage"><div class="dexbuildertabs"></div><div class="dexbuildersub">' +
				'<p class="dexsubbar"><button class="button" name="closeDexTab"><i class="fa fa-chevron-left"></i> Dex</button> <strong class="dexsubtitle"></strong></p>' +
				'<ul class="dexformattabs dexscope"></ul><p class="dexpokemonsearch"><input type="search" class="textbox" name="pokemonsearch" placeholder="Search Pok&eacute;mon" size="30" autocomplete="off" />' +
				' <button class="button" name="newDexPokemon" style="display:none"><i class="fa fa-plus"></i> Create</button>' +
				'<button class="button" name="newDexEffect" style="display:none"><i class="fa fa-plus"></i> Create</button> <span class="dexsourcepick"></span> <span class="dexselectbar dexselectslot"></span></p>' +
				'<div class="dextabempty"></div><div class="dexpokemon"></div><div class="dexformatpage"></div><div class="dextierpage" style="display:none"></div></div></div>' +
				'<div class="dexmonpage" style="display:none"></div>';
			this.$('.teampane').html(buf);
			this.loadDex(summary);
		},
		loadDex: function (summary) {
			var self = this;
			if (this.dexSummary && this.dexSummary.hash !== summary.hash) delete DexViews.entries[summary.id];
			DexViews.loadEntries(summary.id);
			this.dexSummary = summary;
			this.$('.dexbuildertabs').html(this.dexTabsHTML(summary));
			this.dexLoading = true;
			DexViews.load(summary).then(function (loadedView) {
				if (self.dexid !== summary.id || self.dexSummary !== summary) return;
				self.dexLoading = false;
				self.renderBuilderDex(summary, loadedView);
			}, function (err) {
				self.dexLoading = false;
				if (self.dexid === summary.id) self.$('.dextabempty').show().html('<p>' + BattleLog.escapeHTML(err.message) + '</p>');
			});
		},
		dexKey: function (summary) {
			return summary.hash + summary.updated + JSON.stringify(summary.formats);
		},
		dexTabs: function (summary) {
			return summary.counts.map(function (count, i) {
				return [i, TAB_ICONS[count.table], count.name, count.table];
			}).concat([['tiers', 'sort-amount-desc', "Tiers"], ['formats', 'trophy', "Formats"]]);
		},
		dexTabsHTML: function (summary, view) {
			var gen = DexViews.genOf(summary.mod);
			var unused = { Abilities: gen <= 2 && "abilities", Items: gen <= 1 && "held items" };
			var cells = {};
			$.each(summary.counts, function (i, count) {
				cells[count.table] = ['name="showDexTab" value="' + i + '"' + (unused[count.table] ? ' disabled title="Gen ' + gen + ' has no ' + unused[count.table] + '"' : ''),
					count.total + '<small>' + (count.custom ? ' <span class="dexadded" title="' + count.custom + ' added">+' + count.custom + '</span>' : '') +
					(count.modified ? ' <span class="dexchanged" title="' + count.modified + ' changed">~' + count.modified + '</span>' : '') + '</small>'];
			});
			var tiers = '';
			var types = '';
			var stats = '';
			if (view) {
				var dex = view.dex;
				var all = Object.keys(view.species).map(function (id) { return dex.species.get(id); });
				var tally = {};
				$.each(all, function (i, species) { tally[species.tier] = (tally[species.tier] || 0) + 1; });
				var shares = {};
				$.each(all, function (i, species) {
					$.each(species.types, function (j, type) { shares[type] = (shares[type] || 0) + 1; });
				});
				var typeNames = Object.keys(shares).sort(function (a, b) { return shares[b] - shares[a]; });
				types = '<label>Types</label><button ' + cells.TypeChart[0] + '>' + typeNames.map(function (type) {
					return '<span title="' + BattleLog.escapeHTML(type) + ': ' + shares[type] + ' Pok&eacute;mon" style="flex:' + shares[type] + ';background-image:url(' + /src="([^"]*)"/.exec(Dex.getTypeIcon(type))[1] + ')"></span>';
				}).join('') + '</button>';
				tiers = SINGLES_TIERS.filter(function (tier) { return tally[tier] / all.length >= 0.03 && tier !== 'Illegal' && tier !== 'Unreleased'; }).slice(0, 4).map(function (tier, i) {
					return '<span class="detailcell' + (i ? '' : ' detailcell-first') + '"><label>' + BattleLog.escapeHTML(tier) + '</label>' + tally[tier] + '</span>';
				}).join('');
				$.each(BattleStatNames, function (stat, statName) {
					var values = all.map(function (species) { return species.baseStats[stat]; }).sort(function (a, b) { return a - b; });
					var mid = values[values.length >> 1] || 0;
					var left = Math.min((values[0] || 0) * 75 / 255, 75);
					var width = Math.max(Math.min((values[values.length - 1] || 0) * 75 / 255, 75) - left, 2);
					var tick = Math.min(Math.max(Math.min(mid * 75 / 255, 75) - left - 1, 0), width - 2);
					var low = values[0] || 0;
					var high = values[values.length - 1] || 0;
					var band = [0, 0.25, 0.5, 0.75, 1].map(function (step) {
						return 'hsl(' + Math.min(Math.floor((low + (high - low) * step) * 180 / 255), 360) + ',40%,75%)';
					}).join(',');
					stats += '<span class="statrow"><label>' + statName + '</label> <span class="statgraph"><span style="margin-left:' + left + 'px;width:' + width + 'px;background:linear-gradient(to right,transparent ' + tick + 'px,#555555 ' + tick + 'px,#555555 ' + (tick + 2) + 'px,transparent ' + (tick + 2) + 'px),linear-gradient(to right,' + band + ');"></span></span> <em>' + mid + '</em></span>';
				});
			}
			var buf = '<div class="teamchartbox dexhome"><ol class="teamchart"><li></li><br />';
			buf += '<li class="format-select"><label class="label">Formats:</label><button class="select formatselect teambuilderformatselect" name="showDexTab" value="formats">' +
				(summary.formats.length ? summary.formats.length + ' formats' : '<em>No formats</em>') + '</button></li>';
			buf += '<li><div class="setchart-nickname"><label>World</label><button class="textbox dexfield" name="openDexSettings">' + BattleLog.escapeHTML(worldLabel(summary)) + '</button></div>';
			buf += '<div class="setchart dexhomechart pixelated" style="background-image:url(' + Dex.resourcePrefix + 'sprites/gen5/substitute.png);">';
			buf += '<div class="setcol setcol-icon"><div class="setcell-sprite"></div><div class="setcell setcell-pokemon"><label>Pok&eacute;mon</label><button class="textbox dexfield" ' + cells.Pokedex[0] + '>' + cells.Pokedex[1] + '</button></div></div>';
			buf += '<div class="setcol setcol-details"><div class="setrow"><div class="setcell setcell-details"><label>Tiers</label><button class="textbox setdetails" name="showDexTab" value="tiers">' + tiers + '</button></div></div>';
			buf += '<div class="setrow setrow-icons"><div class="setcell setcell-typeicons">' + types + '</div></div>';
			buf += '<div class="setrow"><div class="setcell setcell-item"><label>Items</label><button class="textbox dexfield" ' + cells.Items[0] + '>' + cells.Items[1] + '</button></div>';
			buf += '<div class="setcell setcell-ability"><label>Abilities</label><button class="textbox dexfield" ' + cells.Abilities[0] + '>' + cells.Abilities[1] + '</button></div></div></div>';
			buf += '<div class="setcol setcol-moves"><div class="setcell"><label>Moves</label><button class="textbox dexfield" ' + cells.Moves[0] + '>' + cells.Moves[1] + '</button></div>';
			var entries = DexViews.entries[summary.id];
			var categories = { Physical: 0, Special: 0, Status: 0 };
			if (view && entries) {
				for (var id in entries.Moves) categories[view.dex.moves.get(id).category]++;
			}
			$.each(categories, function (category, count) {
				buf += '<div class="setcell"><button class="textbox dexfield" name="showDexCategory" value="' + category + '">' + Dex.getCategoryIcon(category) + ' ' + category + (view && entries ? ' ' + count : '') + '</button></div>';
			});
			buf += '</div><div class="setcol setcol-stats"><div class="setrow"><label>Stats</label><button class="textbox setstats" ' + cells.Pokedex[0] + '>';
			buf += '<span class="statrow statrow-head"><label></label> <span class="statgraph"></span> <em>Median</em></span>' + stats + '</button></div></div></div></li>';
			buf += '<li><button name="newDexPokemon" class="button big"><i class="fa fa-plus"></i> Add Pok&eacute;mon</button></li>';
			return buf + '</ol></div>';
		},
		renderBuilderDex: function (summary, loadedView) {
			var sameView = this.dexBaseView === loadedView && this.dexSearch;
			this.settleDexSave();
			this.dexBaseView = loadedView;
			this.applyDexDraft();
			var dexView = this.dexView;
			this.$('.dexbuildertabs').html(this.dexTabsHTML(summary, dexView));
			var formats = summary.formats.map(function (format) { return format.id; });
			var oldFormat = this.dexFormat;
			if (!formats.includes(this.dexFormat)) this.dexFormat = formats[0] || '';
			if (sameView) {
				if (this.dexTab === 'formats') this.refreshDexFormat(oldFormat !== this.dexFormat);
				if (this.dexTab === 'tiers') this.renderDexTiers();
				return;
			}
			var panel = this.dexPanel;
			this.dexFormatId = '';
			this.dexFormatSearch = null;
			this.setupDexSearch(dexView);
			var pending = this.pendingSpecies;
			this.pendingSpecies = null;
			var species = this.dexSpecies;
			var pendingEffect = this.pendingEffect;
			this.pendingEffect = null;
			if (pending && dexView.species[toID(pending)]) {
				this.openDexPokemon(pending);
			} else if (pendingEffect) {
				this.openDexEffect(pendingEffect[0], pendingEffect[1]);
			} else if (this.dexEffect) {
				this.openDexEffect(this.dexEffect.table, this.dexEffect.id, this.dexEffect.from, true);
			} else if (species) {
				if (dexView.species[species.id]) {
					this.reopenDexPokemon(species.name, panel);
				} else {
					this.closeDexPokemon();
				}
			} else if (this.dexFamilyOf) {
				if (dexView.species[toID(this.dexFamilyOf)]) {
					this.openDexFamily(this.dexFamilyOf);
				} else {
					this.closeDexPokemon();
				}
			}
		},
		closeDexTab: function (value, button) {
			if (button) return this.leaveDex(button, function () { this.closeDexTab(); });
			this.showDexTab('');
			this.dexScroller().scrollTop(0);
		},
		renderDexTiers: function () {
			var self = this;
			var formatid = this.tierFormat;
			if (!this.dexSummary.formats.some(function (format) { return format.id === formatid; })) formatid = this.tierFormat = '';
			if (!formatid) return this.renderDexTierPage(null);
			DexViews.ui.request('dexformat', this.dexFormatTarget(formatid)).then(function (details) {
				if (self.tierFormat === formatid && self.dexTab === 'tiers') self.renderDexTierPage(details);
			}, function (err) {
				if (self.tierFormat === formatid) self.$('.dextierpage').html('<p>' + BattleLog.escapeHTML(err.message) + '</p>');
			});
		},
		renderDexTierPage: function (details) {
			var room = this;
			var scroller = this.dexScroller();
			var top = scroller.scrollTop();
			var style = this.tierStyle || 'singles';
			if (details) {
				var probe = {};
				DexViews.ui.setTierStyle(probe, details);
				style = DexViews.ui.searchView(probe);
			}
			var info = TIER_STYLES.filter(function (entry) { return entry[0] === style; })[0];
			var formatid = details ? details.id : '';
			var base = {};
			var own = $.extend(true, {}, details ? details.tiers : {});
			$.each(this.dexTierOps(), function (i, op) {
				if (op.reset) {
					if (op.format === formatid) own = {};
					return;
				}
				var target = !op.format ? base : op.format === formatid ? own : null;
				if (!target) return;
				$.each(op.species, function (j, name) {
					var entry = target[toID(name)] || (target[toID(name)] = {});
					if (op.tier) entry[op.field] = op.tier;
					else delete entry[op.field];
				});
			});
			var overrides = $.extend(true, {}, base, own);
			var overridden = Object.keys(own).some(function (id) { return !$.isEmptyObject(own[id]); });
			this.tierBaseOverrides = base;
			this.tierDetails = details;
			this.tierActiveStyle = style;
			var buf = '<p><label class="label">Format:</label><button class="select formatselect" name="selectTierFormat" value="' + BattleLog.escapeHTML(this.tierFormat || '') + '">' +
				(this.tierFormat ? BattleLog.escapeFormat(this.tierFormat) : '(All formats)') + '</button>' + (this.dexEditable ? this.dexSaveHTML('button dexsave') : '') + '</p>';
			buf += '<p><label class="label">Tiers: <select name="tierstyle" class="button"' + (details && !this.dexEditable ? ' disabled' : '') + '>' + TIER_STYLES.map(function (entry) {
				return '<option value="' + entry[0] + '"' + (entry[0] === style ? ' selected' : '') + '>' + entry[1] + '</option>';
			}).join('') + '</select></label></p>';
			if (details) {
				var columns = (details.tiercolumns || []).map(function (column) { return TIER_COLUMNS[column]; });
				buf += '<p><small>' + (columns.length ? "This format's bans use the " + columns.join(" and ") + " tiers." : "This format doesn't ban by tier, so tiers here don't change what's allowed.") + '</small></p>';
				if (this.dexEditable && info[2] && overridden) buf += '<p><button class="button" name="resetDexTiers">Reset to All formats</button></p>';
			}
			buf += '<p class="dextierbar"><input type="search" class="textbox" name="tiersearch" placeholder="Search Pok&eacute;mon" size="24" autocomplete="off" />';
			if (this.dexEditable && info[2]) buf += ' <span class="dextierselection dexselectslot"></span>';
			buf += '</p><div class="teambuilder-results dextierlist"></div>';
			this.$('.dextierpage').html(buf);
			var $list = this.$('.dextierlist');
			var search = this.tierSearch = this.createDexList($list, 'dexListZoom');
			this.scaleDex();
			DexViews.ui.rowClasses(search, function (id, type) {
				var speciesid = toID(id);
				return type === 'pokemon' && own[speciesid] && own[speciesid][info[2]] ? ' dextieroverride' : '';
			});
			this.tierSelect = DexViews.ui.selectable(search, {
				type: function () { return 'pokemon'; },
				enabled: function () { return room.dexEditable && !!info[2]; },
				canSelect: function () { return true; },
				$bar: function () { return room.$('.dextierselection'); },
				actions: function () {
					return [{ label: "Move to tier&hellip;", icon: 'sort-amount-desc', applies: function () { return true; }, run: function (ids, button) {
						app.addPopup(DexTierPopup, { room: room, species: ids.map(function (id) { return room.dexView.dex.species.get(id).name; }), sourceEl: button });
					} }];
				}
			});
			DexViews.ui.viewSearch(search, this.dexView, function (typedSearch) {
				typedSearch.tierView = style;
				typedSearch.tierOverrides = overrides;
			});
			search.setType('pokemon', 'gen' + this.dexView.gen);
			this.tierSelect.render();
			scroller.scrollTop(top);
		},
		selectTierFormat: function (value, button) {
			var room = this;
			var summary = this.dexSummary;
			app.addPopup(DexViews.ui.DexFormatPopup, {
				format: this.tierFormat || '', sourceEl: button, section: summary.name, dexid: summary.id, selectType: 'watch',
				formats: summary.owner ? null : summary.formats.map(function (each) { return each.id; }),
				onselect: function (format) {
					room.leaveDex(button, function () {
						this.tierFormat = format;
						this.renderDexTiers();
					});
				}
			});
		},
		changeTierStyle: function (e) {
			this.selectTierStyle(e.currentTarget.value);
		},
		selectTierStyle: function (style) {
			if (this.tierDetails) {
				this.draftDex('formats', this.tierDetails.id, { id: this.tierDetails.id, name: this.tierDetails.name, tierview: style });
				this.renderDexTiers();
				return;
			}
			this.tierStyle = style;
			this.renderDexTierPage(null);
		},
		searchDexTiers: function (e) {
			this.tierSearch.find(e.currentTarget.value);
		},
		clickDexTierEntry: function (e) {
			e.preventDefault();
			if (this.tierSelect.click(e)) return;
			var entry = e.currentTarget.dataset.entry.split('|');
			if (entry[0] !== 'pokemon') {
				if (this.tierSearch.addFilter(e.currentTarget)) this.tierSearch.find('');
				return;
			}
			if (!this.dexEditable || ['vgc', 'dexorder'].includes(this.tierActiveStyle)) return;
			e.stopPropagation();
			app.dismissPopups();
			app.addPopup(DexTierPopup, { room: this, species: [this.dexView.dex.species.get(entry[1]).name], sourceEl: e.currentTarget });
		},
		saveDexTiers: function (names, tier) {
			var field = TIER_STYLES.filter(function (entry) { return entry[0] === this.tierActiveStyle; }, this)[0][2];
			this.draftDex('tiers', '', { format: this.tierFormat || undefined, field: field, species: names, tier: tier });
			this.renderDexTierPage(this.tierDetails);
		},
		resetDexTiers: function (value, button) {
			var self = this;
			app.addPopup(DexConfirmPopup, {
				message: 'Put every Pok&eacute;mon in ' + BattleLog.escapeFormat(this.tierFormat) + ' back on its All formats tier?',
				button: "Reset tiers",
				sourceEl: button,
				callback: function () {
					self.draftDex('tiers', '', { format: self.tierFormat, field: 'tier', reset: true });
					self.renderDexTierPage(self.tierDetails);
				}
			});
		},
		dexScroller: function () {
			return this.$('.teampane');
		},
		show: function () {
			Room.prototype.show.apply(this, arguments);
			this.scaleDex();
		},
		showDexTab: function (tab, button) {
			if (button) return this.leaveDex(button, function () { this.showDexTab(tab); });
			var home = tab === '' || tab === null || tab === undefined;
			this.$el.toggleClass('dexsubpage', !home);
			if (home) {
				this.dexTab = '';
				return;
			}
			if (tab !== this.dexTab) this.dexScroller().scrollTop(0);
			if (String(tab) !== this.dexTab) {
				this.dexScope = 'in';
				this.dexSource = '';
			}
			if (this.dexSelect) this.dexSelect.stop();
			if (!this.dexSearch) {
				this.dexTab = String(tab);
				return;
			}
			tab = String(tab || 0);
			this.$('.dexpage button[name=showDexTab]').removeClass('cur').filter('[value="' + tab + '"]').addClass('cur');
			var tiers = tab === 'tiers';
			this.$('.dextierpage').toggle(tiers);
			this.scaleDex();
			if (tiers) {
				this.$el.removeClass('dextypespage');
				this.dexTab = 'tiers';
				this.$('.dexscope, .dexpokemonsearch, .dexpokemon, .dextabempty, .dexformatpage').hide();
				this.$('.dexsubtitle').text("Tiers");
				this.renderDexTiers();
				return;
			}
			this.dexTab = tab;
			var count = this.dexSummary.counts[tab];
			var kind = count && { Pokedex: 'pokemon', Moves: 'move', Abilities: 'ability', Items: 'item' }[count.table];
			var pokemon = !!kind;
			var formats = tab === 'formats';
			var types = !pokemon && !formats;
			this.$el.toggleClass('dextypespage', types);
			if (count && count.table !== 'Pokedex') DexViews.loadEntries(this.dexid);
			if (kind) this.$('input[name=pokemonsearch]').attr('placeholder', $('<span>').html('Search ' + count.name).text());
			var typedSearch = this.dexSearch.engine.typedSearch;
			if (kind && (typedSearch.searchType !== kind || typedSearch.dexScope !== this.dexScopeKey(kind))) {
				this.$('input[name=pokemonsearch]').val('');
				this.dexSearch.setType(kind, 'gen' + this.dexSourceGen(kind));
			}
			this.$('.dexpokemonsearch').toggle(pokemon);
			this.$('.dexpokemon').toggle(pokemon);
			this.$('.dextabempty').toggle(types).empty();
			if (types) this.refreshDexTypes();
			this.$('.dexformatpage').toggle(formats);
			if (pokemon) this.dexSearch.updateScroll();
			if (formats && this.dexFormatId !== this.dexFormat) this.openDexFormat(this.dexFormat);
			if (formats && this.dexFormatSearch) this.dexFormatSearch.updateScroll();
			this.$('.dexsubtitle').html(this.dexTabs(this.dexSummary).filter(function (entry) { return String(entry[0]) === tab; })[0][2]);
			var table = this.dexSummary.counts[this.dexTab] && this.dexSummary.counts[this.dexTab].table;
			this.$('button[name=newDexPokemon]').toggle(this.dexEditable && table === 'Pokedex' && this.dexScope !== 'out');
			this.$('button[name=newDexEffect]').toggle(this.dexEditable && !!EFFECT_KINDS[table] && this.dexScope !== 'out').attr('title', 'Create a new ' + EFFECT_KINDS[table]);
			var scopeTabs = this.dexScopeHTML(this.dexKind());
			this.$('.dexscope').html(scopeTabs).toggle(!!scopeTabs);
			this.$('.dexsourcepick').html(this.dexSourceHTML(kind));
			this.dexSelect.render();
			if (this.dexTab !== 'formats' || this.dexFormat) return;
			this.$('.dexformatpage').html('<div class="pad"><p><em>This dex has no formats yet.</em></p>' +
				(this.dexEditable ? '<p><button class="button" name="newDexFormat"><i class="fa fa-plus"></i> New format</button></p>' : '') + '</div>');
		},
		dexScrollerWidth: function () {
			var $scroller = this.dexScroller();
			return $scroller.length && $scroller[0].clientWidth - parseFloat($scroller.css('padding-left')) - parseFloat($scroller.css('padding-right'));
		},
		setupDexSearch: function (view) {
			this.dexSearchView = view;
			var dexid = this.dexid;
			var room = this;
			var search = this.dexSearch = this.createDexList(this.$('.dexpokemon'), 'dexListZoom');
			this.dexSelect = DexViews.ui.selectable(search, this.dexSelectOptions(function () {
				return search.engine.typedSearch ? search.engine.typedSearch.searchType : '';
			}));
			var entryResults = DexViews.ui.dexEntryResults(dexid);
			DexViews.ui.viewSearch(search, view, function (typedSearch, searchType) {
				entryResults(typedSearch, searchType);
				room.scopeDexSearch(typedSearch, searchType);
			});
			this.scaleDex();
			search.setType('pokemon', 'gen' + view.gen);
			this.showDexTab(this.dexTab);
		},
		renderDexTypes: function () {
			DexViews.current = this.dexView;
			var dex = this.dexView.dex;
			var names = dex.types.names().filter(function (name) { return dex.types.get(name).exists !== false; });
			var editable = this.dexEditable;
			var buf = '<div class="teamwrapper">' + (this.dexEditable ? '<div class="pad"><button name="closeDexTab" class="button"><i class="fa fa-chevron-left"></i> Dex</button></div>' : '') +
				'<div class="teamchartbox individual"><ol class="teamchart"><li>';
			if (editable) {
				buf += '<div class="setmenu">' + this.dexSaveHTML('dexsave') +
					(this.dexTypesResettable().length ? ' <button name="resetDexTypes"><i class="fa fa-undo"></i>Reset to base</button>' : '') + '</div>';
			}
			buf += '<div class="setchart ladder dextypechart' + (editable ? ' dextypeedit' : '') + '"><table>';
			var deleteButton = function (name, className) {
				var escaped = BattleLog.escapeHTML(name);
				return '<th class="' + className + '"><button class="dextypex" name="deleteDexType" value="' + escaped + '" title="Delete ' + escaped + '">&times;</button></th>';
			};
			var plusButton = '<button class="dextypex dextypeplus" name="newDexEffect" title="Create a new type">+</button>';
			var xcol = editable ? '<th class="dextypebare dextypexcol"></th>' : '';
			if (editable) {
				buf += '<tr class="dextypexrow">' + xcol + '<th class="dextypebare dextypelabel"></th>' + names.map(function (name) {
					return deleteButton(name, 'dextypebare');
				}).join('') + '</tr>';
			}
			buf += '<tr class="dextypeheads">' + xcol + '<th class="dextypelabel"></th>';
			var typeHeader = function (name, className) {
				return '<th' + (className ? ' class="' + className + '"' : '') + ' title="' + BattleLog.escapeHTML(name) + '"' + (editable ? ' data-type="' + BattleLog.escapeHTML(name) + '"' : '') + '>' + Dex.getTypeIcon(name) + '</th>';
			};
			for (var i = 0; i < names.length; i++) buf += typeHeader(names[i]);
			if (editable) buf += '<th class="dextypebare">' + plusButton + '</th>';
			buf += '</tr>';
			for (var i = 0; i < names.length; i++) {
				buf += '<tr>' + (editable ? deleteButton(names[i], 'dextypebare dextypexcol') : '') + typeHeader(names[i], 'dextypelabel');
				for (var j = 0; j < names.length; j++) {
					var taken = (dex.types.get(names[j]).damageTaken || {})[names[i]] || 0;
					buf += '<td class="' + ['', 'super', 'resist', 'immune'][taken] + '"' +
						(editable ? ' data-attacker="' + BattleLog.escapeHTML(names[i]) + '" data-defender="' + BattleLog.escapeHTML(names[j]) + '"' : '') + '>' + ['', '2', '&frac12;', '0'][taken] + '</td>';
				}
				buf += '</tr>';
			}
			if (editable) buf += '<tr>' + xcol + '<th class="dextypebare dextypelabel">' + plusButton + '</th></tr>';
			return buf + '</table></div></li></ol></div></div>';
		},
		refreshDexTypes: function () {
			this.$('.dextabempty').html(this.renderDexTypes());
			this.scaleDex();
			var chart = this.$('.dextypechart')[0];
			var table = chart.querySelector('table');
			var width = table.offsetWidth;
			var height = table.offsetHeight;
			var zoom = Math.min((chart.clientWidth - 16) / width, (chart.clientHeight - 16) / height);
			if (zoom > 0) {
				table.style.transform = 'translate(' + (chart.clientWidth - width * zoom) / 2 + 'px, ' + (chart.clientHeight - height * zoom) / 2 + 'px) scale(' + zoom + ')';
			}
		},
		dexTypesResettable: function () {
			var entries = DexViews.entries[this.dexid];
			var effects = this.dexDraft && this.dexDraft.effects || {};
			var ids = Object.keys(effects).filter(function (key) { return key.indexOf('TypeChart:') === 0; }).map(function (key) { return key.slice(10); });
			for (var id in entries && entries.types) {
				if (entries.types[id] === 'edited' && ids.indexOf(id) < 0) ids.push(id);
			}
			return ids;
		},
		resetDexTypes: function (value, button) {
			var room = this;
			app.addPopup(DexConfirmPopup, {
				message: 'Reset the type chart to its base?',
				button: "Reset to base",
				sourceEl: button,
				callback: function () {
					var entries = DexViews.entries[room.dexid];
					var names = room.dexTypesResettable().filter(function (id) {
						if (room.dexDraft) delete room.dexDraft.effects['TypeChart:' + id];
						return entries && entries.types[id] === 'edited';
					}).map(function (id) { return room.dexView.dex.types.get(id).name; });
					room.applyDexDraft();
					if (names.length) room.editDex({ deletetype: names });
					room.refreshDexTypes();
				}
			});
		},
		deleteDexType: function (name) {
			var escaped = BattleLog.escapeHTML(name);
			var vanilla = !!window.BattleTypeChart[toID(name)];
			confirmTypeEdit(this, name, (vanilla ? 'Remove the ' : 'Delete the ') + escaped + ' type from this dex?', "Delete",
				vanilla ? { type: { name: name, removed: true } } : { deletetype: name });
		},
		openDexType: function (e) {
			e.stopPropagation();
			app.addPopup(DexTypePopup, { room: this, name: e.currentTarget.dataset.type, sourceEl: e.currentTarget });
		},
		cycleDexTypeMatchup: function (e) {
			var cell = e.currentTarget.dataset;
			var taken = this.dexView.dex.types.get(cell.defender).damageTaken || {};
			var damageTaken = {};
			damageTaken[cell.attacker] = [2, 0.5, 0, 1][taken[cell.attacker] || 0];
			this.draftDex('effects', 'TypeChart:' + toID(cell.defender), { name: cell.defender, damageTaken: damageTaken });
			this.refreshDexTypes();
		},
		scaleDex: function () {
			var monWidth = this.$('.dexmonpage').width();
			if (monWidth) this.$('.teamwrapper').css('transform', monWidth < 640 ? 'scale(' + monWidth / 640 + ')' : 'none').toggleClass('scaled', monWidth < 640);
			var width = this.dexScrollerWidth();
			if (!width) return;
			var bleed = parseFloat(this.dexScroller().css('padding-left'));
			this.dexListZoom = width < 640 ? (width + bleed) / 640 : 1;
			this.dexFormatZoom = width < 670 ? (width + bleed) / 670 : 1;
			var observer = this.dexScaleObserver || (this.dexScaleObserver = new ResizeObserver(function (entries) {
				for (var i = 0; i < entries.length; i++) {
					var el = entries[i].target;
					el.style.marginBottom = el.dexZoom === 1 ? '' : -el.offsetHeight * (1 - el.dexZoom) + 'px';
				}
			}));
			var scale = function ($box, zoom, boxWidth) {
				$box.each(function () {
					this.dexZoom = zoom;
					observer.observe(this);
				}).css({
					transform: zoom === 1 ? '' : 'scale(' + zoom + ')',
					width: zoom === 1 ? '' : boxWidth + 'px',
					marginLeft: zoom === 1 ? '' : -bleed + 'px',
					marginRight: zoom === 1 ? '' : -boxWidth * (1 - zoom) + 'px'
				}).each(function () {
					this.style.marginBottom = zoom === 1 ? '' : -this.offsetHeight * (1 - zoom) + 'px';
				});
			};
			scale(this.$('.dexpokemon, .dextierlist'), this.dexListZoom, 640);
			scale(this.$('.dexformatwrapper'), this.dexFormatZoom, 670);
			this.updateDexScroll();
		},
		createDexList: function ($list, zoom) {
			var room = this;
			var search = new BattleSearch($list, this.dexScroller());
			search.$viewport = {
				scrollTop: function () {
					return room.dexScroller()[0].scrollTop / (room[zoom] || 1);
				},
				height: function () {
					return room.dexScroller()[0].clientHeight / (room[zoom] || 1);
				}
			};
			this.dexLists = (this.dexLists || []).filter(function (other) {
				return other.el !== search.el && $.contains(document.documentElement, other.el);
			});
			this.dexLists.push(search);
			return search;
		},
		updateDexScroll: function () {
			$.each(this.dexLists || [], function (i, search) {
				if ($(search.el).is(':visible')) search.updateScroll();
			});
		},
		searchPokemon: function (e) {
			this.dexSearch.find(e.currentTarget.value);
		},
		searchPokemonKey: function (e) {
			if (e.keyCode === 8 && !e.currentTarget.value) this.dexSearch.removeFilter();
		},
		clickDexEntry: function (e) {
			e.preventDefault();
			if (this.dexSelect.click(e)) return;
			var entry = e.currentTarget.dataset.entry.split('|');
			if (SOURCED[entry[0]] && entry[0] === this.dexKind() && this.dexScope === 'out') {
				this.openSourceEntry(entry[0], entry[1]);
				return;
			}
			if (entry[0] === 'pokemon') {
				this.leaveDex(e.currentTarget, function () { this.openDexFamily(entry[1]); });
				return;
			}
			var table = DexViews.ui.ENTRY_TABLES[entry[0]];
			if (table) {
				this.leaveDex(e.currentTarget, function () { this.openDexEffect(table, entry[1]); });
				return;
			}
			if (!this.dexSearch.addFilter(e.currentTarget)) return;
			this.$('input[name=pokemonsearch]').val('');
			this.dexSearch.find('');
		},
		dexSelectOptions: function (type) {
			var room = this;
			return {
				type: type,
				enabled: function () { return room.dexEditable; },
				canSelect: function () { return true; },
				$bar: function () { return room.$('.dexselectbar'); },
				actions: function () { return room.dexSelectActions(type()); }
			};
		},
		dexSelectActions: function (kind) {
			var room = this;
			var entries = DexViews.entries[this.dexid];
			if (!entries) return [];
			if (this.dexScope === 'out' && SOURCED[kind]) {
				var source = this.dexSource || '';
				return [{ label: "Add to dex", icon: 'plus', applies: function () { return true; }, run: function (ids, button, done) {
					room.addDexEntriesFrom(kind, source, ids);
					done();
				} }];
			}
			if (kind === 'pokemon') {
				return [
					{ label: "Delete", icon: 'trash', applies: function () { return true; }, run: function (ids, button, done) {
						room.deleteDexEntries('Pokedex', ids, false, button, done);
					} },
					{ label: "Reset", icon: 'undo', applies: function (id) { return room.dexResettable('Pokedex', id); }, run: function (ids, button, done) {
						room.deleteDexEntries('Pokedex', ids, true, button, done);
					} }
				].concat(this.dexCopyActions('Pokedex'));
			}
			var table = DexViews.ui.ENTRY_TABLES[kind];
			var mine = entries.own[table] || {};
			return [
				{ label: "Delete", icon: 'trash', applies: function (id) { return mine[id] === 'custom' || !!entries[table][id]; }, run: function (ids, button, done) {
					room.deleteDexEntries(table, ids, false, button, done);
				} },
				{ label: "Reset", icon: 'undo', applies: function (id) { return room.dexResettable(table, id); }, run: function (ids, button, done) {
					room.deleteDexEntries(table, ids, true, button, done);
				} }
			].concat(this.dexCopyActions(table));
		},
		dexSourceData: null,
		dexKind: function () {
			var count = this.dexSummary && this.dexSummary.counts[this.dexTab];
			return count && { Pokedex: 'pokemon', Moves: 'move', Abilities: 'ability', Items: 'item' }[count.table] || '';
		},
		dexSourceView: function (kind) {
			var data = this.dexSourceData;
			if (!this.dexSource && kind === 'pokemon') return this.dexView;
			return data && data.key === kind + ':' + (this.dexSource || '') ? data.view || this.dexView : null;
		},
		dexSourceIds: function (kind) {
			var entries = DexViews.entries[this.dexid];
			if (!this.dexSource && kind === 'pokemon') return Object.keys(entries ? entries.world : {});
			return this.dexSourceView(kind) ? this.dexSourceData.ids : [];
		},
		dexScopeKey: function (kind) {
			if (this.dexScope !== 'out' || !SOURCED[kind]) return this.dexScope || 'in';
			return 'out:' + (this.dexSource || '') + (this.dexSourceView(kind) ? ':loaded' : '');
		},
		dexSourceGen: function (kind) {
			var view = this.dexScope === 'out' && SOURCED[kind] && this.dexSourceView(kind);
			return (view || this.dexView).gen;
		},
		dexScopeHTML: function (kind) {
			if (!SOURCED[kind] || !this.dexEditable) return '';
			return ['in', 'out'].map(function (scope) {
				return '<li><button class="button' + (scope === this.dexScope ? ' cur' : '') + '" name="setDexScope" value="' + scope + '">' + (scope === 'in' ? "This dex" : "Other dexes") + '</button></li>';
			}, this).join('');
		},
		dexSourceHTML: function (kind) {
			if (!SOURCED[kind] || this.dexScope !== 'out') return '';
			var current = this.dexSource || '';
			return '<label>from <select name="dexsource" class="button dexsearch">' + optionHTML('', "This dex's world", current) + worldOptions(current, this.dexid) + '</select></label>';

		},
		changeDexSource: function (e) {
			this.dexSource = e.currentTarget.value;
			this.loadDexSource();
		},
		loadDexSource: function () {
			var room = this;
			var kind = this.dexKind();
			var source = this.dexSource || '';
			this.showDexTab(this.dexTab);
			if (this.dexScope !== 'out' || !SOURCED[kind] || this.dexSourceView(kind)) return;
			var key = kind + ':' + source;
			var summary = DexViews.list.filter(function (each) { return each.id === source; })[0];
			var gen = /^gen(\d)/.exec(source);
			Promise.all([DexViews.ui.request('dexsource', this.dexid + ', ' + source + ', ' + kind), summary && DexViews.load(summary)]).then(function (results) {
				if (room.dexKind() + ':' + (room.dexSource || '') !== key) return;
				room.dexSourceData = { key: key, ids: results[0].species, view: results[1] || (gen ? room.genView(Number(gen[1])) : null) };
				room.showDexTab(room.dexTab);
			}, function (err) {
				app.addPopup(Popup, { message: err.message });
			});
		},
		genView: function (gen) {
			return {
				gen: gen, dex: Dex.forGen(gen), species: {}, Pokedex: {}, Learnsets: {}, FormatsData: {}, Moves: {}, Abilities: {}, Items: {}, TypeChart: {},
				sprites: {}, itemSprites: {}, typeSprites: {}, images: {}, origins: {}
			};
		},
		scopeDexSearch: function (typedSearch, searchType) {
			var view = this.dexView;
			var entries = DexViews.entries[this.dexid];
			var shownInDex = DexViews.ui.shownInDex;
			typedSearch.dexScope = this.dexScopeKey(searchType);
			if (this.dexScope !== 'out' || !SOURCED[searchType]) return;
			var source = this.dexSourceView(searchType);
			var table = DexViews.ui.ENTRY_TABLES[searchType];
			var getter = DexViews.ui.GETTERS[table];
			var pool = {};
			$.each(this.dexSourceIds(searchType), function (i, id) {
				var inDex = searchType === 'pokemon' ? view.species[id] : !entries || entries[table][id];
				if (!inDex && source && source.dex[getter].get(id).exists) pool[id] = 1;
			});
			if (source) {
				typedSearch.dex = source.dex;
				typedSearch.dexView = source;
			}
			typedSearch.dexPool = pool;
			typedSearch.dexFilter = function (row) {
				return row[0] === searchType ? !!pool[row[1]] : shownInDex(typedSearch.dexView, row);
			};
		},
		setDexScope: function (scope) {
			if (scope === this.dexScope) return;
			this.dexScope = scope;
			if (!DexViews.entries[this.dexid]) DexViews.loadEntries(this.dexid);
			this.loadDexSource();
		},
		openSourceEntry: function (kind, name) {
			var table = DexViews.ui.ENTRY_TABLES[kind];
			var source = this.dexSource || this.worldSource(table, toID(name));
			DexViews.ui.openDexPage(app, source);
			var room = app.rooms['dex-' + source];
			var tries = 0;
			var open = function () {
				if (room && room.dexView) return kind === 'pokemon' ? room.openDexFamily(name) : room.openDexEffect(table, toID(name));
				if (++tries < 40) setTimeout(open, 250);
			};
			open();
		},
		worldSource: function (table, id) {
			var parents = this.dexSummary.parents || [];
			var world = baseValue(this.dexSummary);
			if (!parents.length) return GAME_WORLDS.some(function (each) { return each[0] === world; }) ? world : 'gen' + DexViews.genOf(this.dexSummary.mod);
			return parents.filter(function (parentid) {
				var summary = DexViews.list.filter(function (each) { return each.id === parentid; })[0];
				var view = summary && DexViews.views[summary.hash];
				return view && (table === 'Pokedex' ? view.species[id] : view[table][id]);
			})[0] || parents[0];
		},
		addDexEntriesFrom: function (kind, source, ids) {
			var room = this;
			var dex = (this.dexSourceView(kind) || this.dexView).dex;
			var getter = DexViews.ui.GETTERS[DexViews.ui.ENTRY_TABLES[kind]];
			var names = ids.map(function (id) { return dex[getter].get(id).name; });
			var summary = DexViews.list.filter(function (each) { return each.id === source; })[0];
			var add = function (frozen) {
				var edit = {};
				edit[kind === 'pokemon' ? 'addpokemon' : 'add' + kind] = { from: source, names: names, 'static': frozen };
				room.editDex(edit);
			};
			if (!summary) return add(false);
			app.addPopup(DexCopyPopup, { source: summary.name, callback: add });
		},
		dexCopyActions: function (table) {
			var room = this;
			var copies = DexViews.entries[this.dexid].copies[table] || {};
			return [
				{ label: "Make static", icon: 'chain-broken', applies: function (id) { return !!copies[id] && copies[id].follows; }, run: function (ids, button, done) {
					var edit = {};
					edit['freeze' + (table === 'Pokedex' ? 'pokemon' : EFFECT_KINDS[table])] = ids.map(function (id) { return room.dexEntryName(table, id); });
					room.editDex(edit);
					done();
				} }
			];
		},
		dexSavedEdit: function (table, id) {
			var entries = DexViews.entries[this.dexid];
			return !!entries && (table === 'Pokedex' ? !!entries.originals[id] : (entries.own[table] || {})[id] === 'edited');
		},
		dexResettable: function (table, id) {
			var entries = DexViews.entries[this.dexid];
			var copy = entries && entries.copies[table] && entries.copies[table][id];
			if (copy) return copy.edited;
			if (!entries || this.dexSavedEdit(table, id)) return !!entries;
			var pokemon = table === 'Pokedex';
			var layer = this.dexDraft && this.dexDraft[pokemon ? 'pokemon' : 'effects'];
			var custom = pokemon ? entries.originals[id] === null : (entries.own[table] || {})[id] === 'custom';
			return !custom && !!layer && !!layer[pokemon ? id : table + ':' + id];
		},
		dexEntryName: function (table, id) {
			if (table === 'Conditions') return this.dexConditionInfo(id).name;
			return this.dexView.dex[DexViews.ui.GETTERS[table]].get(id).name || id;
		},
		deleteDexEntries: function (table, ids, reset, button, done) {
			var room = this;
			var view = this.dexView;
			var pokemon = table === 'Pokedex';
			var whole = pokemon && !reset;
			var names = ids.map(function (id) { return room.dexEntryName(table, id); });
			var shown = whole ? [] : names;
			$.each(whole ? ids : [], function (i, id) {
				$.each(speciesIds(view, id), function (j, formeid) {
					var name = view.dex.species.get(formeid).name;
					if (view.species[formeid] && shown.indexOf(name) < 0) shown.push(name);
				});
			});
			if (!shown.length) return;
			var noun = pokemon ? 'Pok&eacute;mon' : table.toLowerCase();
			var one = shown.length === 1;
			var message = reset ? 'Reset ' + namesHTML(shown, noun) + ' to ' + (one ? 'its' : 'their') + ' base data?' :
				'Delete ' + namesHTML(shown, noun) + ' from this dex?';
			app.addPopup(DexConfirmPopup, {
				message: message,
				button: reset ? "Reset to base" : "Delete",
				sourceEl: button,
				callback: function () {
					var layer = room.dexDraft && room.dexDraft[pokemon ? 'pokemon' : 'effects'];
					$.each(ids, function (i, id) {
						if (layer) delete layer[pokemon ? id : table + ':' + id];
					});
					var sent = names.filter(function (name, i) { return !reset || room.dexSavedEdit(table, ids[i]); });
					var edit = {};
					edit[(reset ? 'reset' : 'delete') + (pokemon ? 'pokemon' : EFFECT_KINDS[table])] = sent;
					if (sent.length) room.editDex(edit, sent.length === 1 ? sent[0] : '');
					room.applyDexDraft();
					if (done) done();
					if (whole && (room.dexSpecies || room.dexFamilyOf)) room.closeDexPokemon();
				}
			});
		},
		worldDex: function (value, button) {
			var summary = this.dexSummary;
			if (!app.user.get('named')) {
				app.addPopup(Popup, { message: "Log in to make dexes.", sourceEl: button });
				return;
			}
			app.addPopup(PromptPopup, {
				message: "Name of your dex set in " + summary.name + ":",
				button: "Create",
				value: (summary.name + " " + app.user.get('name')).slice(0, 40),
				sourceEl: button,
				callback: function (name) {
					name = $.trim(name);
					if (!name) return;
					app.send('/crq dexcreate ' + JSON.stringify({ name: name, base: summary.id }));
				}
			});
		},
		openDexSettings: function (value, target) {
			app.addPopup(DexSettingsPopup, { room: this, sourceEl: target });
		},
		dexHeadingHTML: function () {
			var summary = this.curSummary;
			var state = this.saveState === 'saving' ? '<i class="fa fa-refresh"></i> Saving...' :
				this.saveState === 'failed' ? '<i class="fa fa-exclamation-triangle"></i> Not saved' :
				this.saveState === 'saved' ? '<i class="fa fa-check"></i> Saved' : '';
			return '<input class="textbox teamnameedit" type="text" size="30" readonly value="' + BattleLog.escapeHTML(summary.name) + '" />' +
				(state ? ' <small class="dexsavestate">' + state + '</small>' : '');
		},
		showDexCategory: function (category) {
			if (!this.dexSearch) return;
			this.showDexTab(this.dexSummary.counts.map(function (count) { return count.table; }).indexOf('Moves'));
			this.dexSearch.engine.filters = null;
			if (!this.dexSearch.engine.addFilter(['category', category])) return;
			this.dexSearch.filters = this.dexSearch.engine.filters;
			this.dexSearch.find('');
		},
		openDexList: function () {
			app.joinRoom('dexbuilder', window.DexBuilderRoom);
		},
		setSaveState: function (state) {
			this.saveState = state;
			if (this.curSummary) this.$('.dexheading').html(this.dexHeadingHTML());
		},
		selectFolder: function (e) {
			var value = e.currentTarget.dataset.value || e.currentTarget.value;
			if (value === '+') {
				this.newDex(e.currentTarget);
				return;
			}
			DexViews.ui.openDexPage(app, value);
		},
		leaveDex: function (sourceEl, callback) {
			if (!this.dexDraft && this.dexSaving && !this.dexSavingDone) {
				this.dexQuitting = callback;
				return;
			}
			if (!this.dexDraft) return callback.call(this);
			app.addPopup(DexUnsavedPopup, { room: this, sourceEl: sourceEl, callback: callback.bind(this) });
		},
		requestLeave: function (e) {
			if (!this.dexDraft) return true;
			this.leaveDex(e && e.currentTarget, function () { app.leaveRoom(this.id); });
			return false;
		},
		newDex: function (sourceEl) {
			if (!app.user.get('named')) {
				app.addPopup(Popup, { message: "Log in to make dexes.", sourceEl: sourceEl });
				return;
			}
			app.addPopup(DexNamePopup, {
				fields: '<p><label class="label">World:<br /><select name="base" class="button dexsearch">' + baseOptions(null) + '</select></label></p>' +
					'<p><label class="label"><input type="checkbox" name="unlisted" /> Private (only people with the link)</label></p>',
				sourceEl: sourceEl,
				callback: function (name, data) {
					app.send('/crq dexcreate ' + JSON.stringify({ name: name, base: data.base, visibility: data.unlisted ? 'private' : 'public' }));
				}
			});
		},
		draftDex: function (kind, key, fields) {
			var draft = this.dexDraft || (this.dexDraft = { pokemon: {}, tiers: [], formats: {}, effects: {} });
			if (kind === 'tiers') draft.tiers.push(fields);
			else if (kind === 'effects') draft.effects[key] = DexViews.mergeEffect(draft.effects[key] || {}, fields, true);
			else mergeFields(draft[kind][key] || (draft[kind][key] = {}), fields);
			if (!this.dexSaving) this.pruneDexDraft(kind, key);
			this.applyDexDraft();
		},
		pruneDexDraft: function (kind, key) {
			var base = this.dexBaseView;
			var fields = this.dexDraft[kind] && this.dexDraft[kind][key];
			if (!base || !fields) return;
			if (kind === 'pokemon') {
				var species = base.dex.species.get(key);
				var learnset = fields.learnset;
				var saved = DexViews.learnsetOf(base, key);
				var inherited = !saved && DexViews.learnsetOf(base, toID(typeof species.battleOnly === 'string' ? species.battleOnly : species.baseSpecies)) || {};
				for (var moveid in learnset) {
					if (saved && (learnset[moveid] === null) === !saved[moveid]) delete learnset[moveid];
				}
				var kept = Object.keys(learnset || {}).filter(function (id) { return learnset[id]; });
				delete fields.learnset;
				pruneSame(fields, species, true);
				if (learnset && !(saved ? $.isEmptyObject(learnset) : kept.length === Object.keys(inherited).length && kept.every(function (id) { return inherited[id]; }))) {
					fields.learnset = learnset;
				}
			} else if (kind === 'effects' && key.indexOf('TypeChart:') === 0) {
				var taken = base.dex.types.get(key.slice(10)).damageTaken || {};
				var multipliers = {};
				for (var source in fields.damageTaken) multipliers[source] = [1, 2, 0.5, 0][taken[source] || 0];
				pruneSame(fields, { damageTaken: multipliers });
			} else if (kind === 'effects' && this.dexEffectData && this.dexEffect.table + ':' + this.dexEffect.id === key) {
				pruneSame(fields, this.dexEffectData.data);
			} else {
				return;
			}
			if (Object.keys(fields).every(function (field) { return field === 'name'; })) delete this.dexDraft[kind][key];
		},
		applyDexDraft: function () {
			var draft = this.dexDraft;
			if (draft && $.isEmptyObject(draft.pokemon) && !draft.tiers.length && $.isEmptyObject(draft.formats) && $.isEmptyObject(draft.effects)) this.dexDraft = null;
			var pokemon = {};
			var effects = {};
			$.each([this.dexSaving, this.dexDraft], function (i, layer) {
				if (!layer) return;
				for (var id in layer.pokemon) mergeFields(pokemon[id] || (pokemon[id] = {}), layer.pokemon[id]);
				for (var key in layer.effects) {
					var split = key.split(':');
					var table = effects[split[0]] || (effects[split[0]] = {});
					table[split[1]] = DexViews.mergeEffect(table[split[1]] || {}, layer.effects[key], true);
				}
			});
			var base = this.dexBaseView;
			if (base) this.dexView = DexViews.current = $.isEmptyObject(pokemon) && $.isEmptyObject(effects) ? base : DexViews.draft(base, pokemon, this.dexView, effects);
			this.updateDexDraftBar();
			if (this.dexSpecies || this.dexFamilyOf || this.dexEffectData) this.markDexEdits();
		},
		dexTierOps: function () {
			return [].concat(this.dexSaving ? this.dexSaving.tiers : [], this.dexDraft ? this.dexDraft.tiers : []);
		},
		dexFormatTarget: function (formatid) {
			var fields = null;
			$.each([this.dexSaving, this.dexDraft], function (i, layer) {
				if (layer && layer.formats[formatid]) fields = $.extend(fields || {}, layer.formats[formatid]);
			});
			return fields ? formatid + ', ' + JSON.stringify(fields) : formatid;
		},
		updateDexDraftBar: function () {
			var draft = this.dexDraft;
			var count = draft ? Object.keys(draft.pokemon).length + draft.tiers.length + Object.keys(draft.formats).length + Object.keys(draft.effects).length : 0;
			this.$el.toggleClass('dexdrafting', !!count);
		},
		dexSaveHTML: function (className) {
			return ' <button name="saveDexDraft" class="' + className + '"><i class="fa fa-floppy-o"></i>' +
				(className === 'dexsave' ? '' : ' ') + 'Save</button>';
		},
		refreshDexPage: function () {
			if (this.dexEffect) return this.renderDexEffect();
			if (this.dexSpecies) return this.reopenDexPokemon(this.dexSpecies.name, this.dexPanel);
			if (this.dexFamilyOf) return this.openDexFamily(this.dexFamilyOf);
			if (this.dexTab === 'tiers') return this.renderDexTierPage(this.tierDetails);
			if (this.dexTab === 'formats') return this.refreshDexFormat();
			if (!this.dexSearch || this.dexSearchView === this.dexView) return;
			var top = this.dexScroller().scrollTop();
			this.setupDexSearch(this.dexView);
			this.dexScroller().scrollTop(top);
		},
		saveDexDraft: function () {
			var draft = this.dexDraft;
			if (!draft) return;
			this.dexSaveWanted = !!this.dexSaving;
			if (this.dexSaving) return;
			this.dexSaving = draft;
			this.dexDraft = null;
			this.dexQuitting = this.dexLeaving;
			this.dexLeaving = null;
			var edit = {};
			var restores = [];
			var add = function (kind, restore) {
				(edit[kind] || (edit[kind] = [])).push(restore[2]);
				restores.push(restore);
			};
			$.each(draft.pokemon, function (id, fields) {
				add('pokemon', ['pokemon', id, fields]);
			});
			$.each(draft.tiers, function (i, op) {
				add('tiers', ['tiers', '', op]);
			});
			$.each(draft.formats, function (id, fields) {
				add('format', ['formats', id, fields]);
			});
			$.each(draft.effects, function (key, fields) {
				add(EFFECT_KINDS[key.split(':')[0]], ['effects', key, fields]);
			});
			this.editDex(edit, '', restores);
			this.updateDexDraftBar();
		},
		resetDexDraft: function () {
			this.dexDraft = null;
			this.dexQuitting = null;
			this.dexLeaving = null;
			this.dexSaveWanted = false;
			this.dexSaving = null;
			this.dexSavingDone = false;
			this.dexBaseView = null;
			this.updateDexDraftBar();
		},
		settleDexSave: function () {
			if (!this.dexSavingDone || this.dexInFlight || this.dexLoading) return;
			this.dexSaving = null;
			this.dexSavingDone = false;
			this.applyDexDraft();
			if (this.dexSaveWanted) this.saveDexDraft();
		},
		editDex: function (edit, label, restore) {
			this.dexEdits = this.dexEdits || [];
			this.dexEdits.push({ dexid: this.curSummary.id, edit: edit, label: label, restore: restore });
			if (!this.dexInFlight) this.nextDexEdit();
		},
		nextDexEdit: function () {
			var next = this.dexInFlight = this.dexEdits.shift() || null;
			if (!next) return;
			this.setSaveState('saving');
			var message = '/crq dexedit ' + next.dexid + ', ' + JSON.stringify(next.edit);
			var limit = app.user.get('registered') ? 2 * 1024 * 1024 : 100 * 1024;
			if (message.length < limit) return app.send(message);
			this.answerDexEdit({ error: "This is too much to save at once (" + Math.ceil(message.length / 1024) + " KB of " + limit / 1024 + " KB" +
				(app.user.get('registered') ? "" : "; log in to save up to 2048 KB") + "). Save fewer changes at a time." });
		},
		answerDexEdit: function (data) {
			var sent = this.dexInFlight;
			if (!sent) return false;
			var answers = this.dexAnswers || (this.dexAnswers = { dexid: sent.dexid, errors: [], failed: [], saved: false });
			if (data.error) {
				answers.errors.push((sent.label ? sent.label + ': ' : '') + data.error);
				if (sent.restore) answers.failed = answers.failed.concat(sent.restore);
			} else {
				answers.saved = true;
			}
			if (data.stale) answers.stale = data.stale;
			if (data.dexes) {
				answers.dexes = data.dexes.map(function (summary) {
					return summary.hash ? summary : (answers.dexes || []).filter(function (old) { return old.id === summary.id; })[0] || summary;
				});
			}
			if (data.skipped) answers.skipped = (answers.skipped || []).concat(data.skipped);
			if (sent.edit['delete'] && !data.error) this.dexDeleted = true;
			if (data.formatid) {
				delete DexViews.formatDetails[data.formatid];
				this.dexFormat = data.formatid;
			}
			this.nextDexEdit();
			if (this.dexInFlight) return true;
			this.dexAnswers = null;
			this.finishDexSave(answers);
			return true;
		},
		finishDexSave: function (answers) {
			var errors = answers.errors;
			var quit = this.dexQuitting;
			this.dexQuitting = null;
			this.setSaveState(errors.length ? 'failed' : 'saved');
			DexViews.ui.showSaveProblems(errors, answers.stale);
			if (errors.length) {
				this.dexLeaving = null;
				this.dexSaveWanted = false;
			}
			if (!errors.length && answers.skipped) app.addPopup(Popup, { message: "Some Pok\u00e9mon weren't added:\n\n- " + answers.skipped.join('\n- ') });
			if (answers.dexid !== this.dexid) return DexViews.ui.listDexes(answers.dexes);
			if (answers.failed.length) {
				var later = this.dexDraft;
				this.dexDraft = null;
				var room = this;
				$.each(answers.failed, function (i, restore) {
					room.draftDex(restore[0], restore[1], restore[2]);
				});
				if (later) {
					var draft = this.dexDraft;
					draft.tiers = draft.tiers.concat(later.tiers);
					$.each(['pokemon', 'formats'], function (i, kind) {
						for (var key in later[kind]) mergeFields(draft[kind][key] || (draft[kind][key] = {}), later[kind][key]);
					});
					for (var key in later.effects) draft.effects[key] = DexViews.mergeEffect(draft.effects[key] || {}, later.effects[key], true);
				}
			}
			if (this.dexSaving && answers.saved) {
				this.dexSavingDone = true;
			} else {
				this.dexSaving = null;
			}
			this.applyDexDraft();
			DexViews.ui.listDexes(answers.dexes);
			if (quit && !errors.length) quit.call(this);
		}
	});

	_.extend(window.DexBuilderRoom.prototype, DexViews.ui.dexSearchPane);

	window.DexViewRoom = window.DexBuilderRoom.extend({
		type: 'dexview',
		title: 'Dex',
		minWidth: 320,
		minMainWidth: 659,
		maxWidth: 659,
		initialize: function () {
			this.$el.addClass('ps-room-light').addClass('scrollable').addClass('dexroom');
			this.$el.html('<div class="teampane"><p><em>Loading...</em></p></div>');
			this.$('.teampane').on('scroll', this.updateDexScroll.bind(this));
			this.update();
		},
		viewedSummary: function () {
			var self = this;
			var dexid = this.id.slice(4).replace(/-\w+pw$/, '');
			var summary = DexViews.list.filter(function (dex) { return dex.id === dexid; })[0];
			if (summary && !DexViews.known[dexid]) return summary;
			if (!DexViews.list.length || this.viewQuerying) return summary || null;
			this.viewQuerying = true;
			DexViews.query(this.id.slice(4)).then(function (data) {
				DexViews.know(data);
			}, function () {
				if (summary) return;
				app.removeRoom(self.id);
				app.addPopup(Popup, { message: "There's no dex called \"" + dexid + "\"." });
			});
			return summary || null;
		},
		update: function () {
			if (this.dexDeleted) {
				if (this.settingsPopup) this.settingsPopup.dismiss();
				app.removeRoom(this.id);
				if (app.rooms.dexbuilder) app.focusRoom('dexbuilder');
				return;
			}
			var summary = this.viewedSummary();
			if (!summary) return;
			var editable = DexViews.ui.canEdit(summary);
			if (this.title !== summary.name || this.dexEditable !== editable) {
				this.title = summary.name;
				this.dexEditable = editable;
				this.$el.toggleClass('dexviewroom', !editable);
				app.topbar.updateTabbar();
			}
			if (editable) {
				var key = JSON.stringify([app.user.get('userid'), summary]);
				if (key === this.teamListKey) return this.settleDexSave();
				this.teamListKey = key;
				return this.updateTeamList(summary);
			}
			this.teamListKey = '';
			if (this.dexid !== summary.id || this.curSummary) {
				this.curSummary = null;
				return this.showDex(summary, false, '');
			}
			if (this.dexKey(summary) !== this.dexKey(this.dexSummary)) return this.loadDex(summary);
			this.$('.dexheader').html(this.dexHeaderHTML(summary));
		},
		dexHeaderHTML: function (summary) {
			var buf = '<h2>' + BattleLog.escapeHTML(summary.name) + '</h2>';
			if (summary.description) buf += '<p>' + BattleLog.escapeHTML(summary.description).replace(/\n/g, '<br />') + '</p>';
			if (!summary.owner) return buf + '<p><button class="button" name="worldDex"><i class="fa fa-globe"></i> Use as world</button></p>';
			buf += '<p><strong>Made by:</strong> ' + BattleLog.escapeHTML(summary.owner);
			if (summary.editors && summary.editors.length) buf += '<br /><strong>Edited by:</strong> ' + BattleLog.escapeHTML(summary.editors.join(', '));
			buf += '<br /><strong>World:</strong> ' + BattleLog.escapeHTML(summary.base) + ' (Gen ' + DexViews.genOf(summary.mod) + ')';
			return buf + '</p><p><button class="button" name="worldDex"><i class="fa fa-globe"></i> Use as world</button></p>';
		},
		dexTabsHTML: function (summary, view) {
			if (this.dexEditable) return window.DexBuilderRoom.prototype.dexTabsHTML.call(this, summary, view);
			return '<div class="dexheader">' + this.dexHeaderHTML(summary) + '</div><ul class="dexformattabs">' + this.dexTabs(summary).map(function (tab) {
				return '<li><button class="button" name="showDexTab" value="' + tab[0] + '">' + tab[2] + '</button></li>';
			}).join('') + '</ul>';
		},
		showDexTab: function (tab) {
			window.DexBuilderRoom.prototype.showDexTab.call(this, this.dexEditable || tab !== '' && tab !== null && tab !== undefined ? tab : '0');
		}
	});

})(window.jQuery);
