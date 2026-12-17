(function ($) {
	var BOOT = [
		"var workers = {}, owed = {}, timers = {};",
		"function stop(key) {",
		"\tif (workers[key]) workers[key].terminate();",
		"\tclearTimeout(timers[key]);",
		"\tdelete workers[key];",
		"\tdelete owed[key];",
		"\tdelete timers[key];",
		"}",
		"function crash(key) {",
		"\tstop(key);",
		"\tparent.postMessage({ key: key, crashed: true }, '*');",
		"}",
		"function watch(key) {",
		"\tclearTimeout(timers[key]);",
		"\ttimers[key] = owed[key] > 0 ? setTimeout(function () { crash(key); }, 30000) : null;",
		"}",
		"addEventListener('message', function (event) {",
		"\tif (event.source !== parent) return;",
		"\tvar data = event.data;",
		"\tif (data.bundle) {",
		"\t\tstop(data.key);",
		"\t\tvar worker = workers[data.key] = new Worker(URL.createObjectURL(new Blob([data.bundle], { type: 'text/javascript' })));",
		"\t\towed[data.key] = 0;",
		"\t\tworker.onmessage = function (e) {",
		"\t\t\tif (workers[data.key] !== worker) return;",
		"\t\t\tif (!e.data.done) return parent.postMessage({ key: data.key, data: e.data }, '*');",
		"\t\t\towed[data.key]--;",
		"\t\t\twatch(data.key);",
		"\t\t};",
		"\t\tworker.onerror = function () { if (workers[data.key] === worker) crash(data.key); };",
		"\t} else if (data.stop) {",
		"\t\tstop(data.key);",
		"\t} else if (workers[data.key]) {",
		"\t\tif (data.message.line !== undefined && !owed[data.key]++) watch(data.key);",
		"\t\tworkers[data.key].postMessage(data.message);",
		"\t}",
		"});",
		"parent.postMessage({ ready: true }, '*');"
	].join('\n');
	var SEND_INTERVAL = 700;
	var MAX_SEND = 60000;

	var frame = null;
	var started = null;
	var ready = null;
	var hosts = {};

	function fetchText(url) {
		return Promise.resolve($.ajax({ url: url, dataType: 'text', cache: true }));
	}

	function start() {
		if (started) return started;
		started = crypto.subtle.digest('SHA-256', new TextEncoder().encode(BOOT)).then(function (digest) {
			var hash = btoa(String.fromCharCode.apply(null, new Uint8Array(digest)));
			return new Promise(function (resolve, reject) {
				frame = document.createElement('iframe');
				frame.setAttribute('sandbox', 'allow-scripts');
				frame.setAttribute('aria-hidden', 'true');
				frame.style.display = 'none';
				frame.srcdoc = '<!DOCTYPE html><meta http-equiv="Content-Security-Policy" content="default-src \'none\'; ' +
					'script-src \'sha256-' + hash + '\' blob: \'unsafe-eval\'; worker-src blob:"><script>' + BOOT + '</script>';
				ready = resolve;
				setTimeout(function () { reject(new Error("The battle frame did not start.")); }, 10000);
				document.body.appendChild(frame);
			});
		});
		return started;
	}

	function layersOf(hash, layers) {
		if (layers[hash]) return Promise.resolve(layers);
		return fetchText(Dex.resourcePrefix + 'dexdata/' + hash + '.json').then(function (text) {
			layers[hash] = text;
			var data = JSON.parse(text);
			return Promise.all((data.parents || (data.parent ? [data.parent] : [])).map(function (parent) {
				return layersOf(parent, layers);
			}));
		}).then(function () {
			return layers;
		});
	}

	function post(key, message) {
		frame.contentWindow.postMessage({ key: key, message: message }, '*');
	}

	function spawn(key, setup) {
		return start().then(function () {
			return Promise.all([
				fetchText(Dex.resourcePrefix + 'simbundle/index.json').then(function (text) {
					var name = JSON.parse(text)['host/' + setup.engine];
					if (!name) throw new Error("No sim bundle found for " + setup.engine + ".");
					return fetchText(Dex.resourcePrefix + 'simbundle/' + name);
				}),
				layersOf(setup.hash, {}).then(function (layers) {
					return setup.sets ? layersOf(setup.sets, layers) : layers;
				}),
				fetchText(Dex.resourcePrefix + 'dexdata/' + setup.mod + '.json')
			]);
		}).then(function (parts) {
			frame.contentWindow.postMessage({ key: key, bundle: parts[0] }, '*');
			post(key, { setup: { hash: setup.hash, engine: setup.engine, mod: setup.mod, layers: parts[1], scripts: JSON.parse(parts[2]) } });
		});
	}

	function flush(host) {
		clearTimeout(host.timer);
		host.timer = null;
		if (!host.out.length) return;
		var wait = host.sent + SEND_INTERVAL - Date.now();
		if (wait <= 0) {
			var chunks = [host.out.shift()];
			while (host.out.length && JSON.stringify(chunks).length + host.out[0].length < MAX_SEND) chunks.push(host.out.shift());
			host.room.send('/hostbattle ' + JSON.stringify(chunks));
			host.sent = Date.now();
			if (chunks[chunks.length - 1].slice(0, 4) === 'end\n') return stop(host.room.id);
			wait = SEND_INTERVAL;
		}
		if (host.out.length) host.timer = setTimeout(function () { flush(host); }, wait);
	}

	function fail(host, message) {
		if (host.checked) return stop(host.key);
		host.out.push('update\n|-message|' + message, 'end\n{}');
		flush(host);
	}

	function finish(host, chunks) {
		var text = chunks.slice(0, host.checked).map(function (chunk) {
			return chunk.split('\n').filter(function (line) { return line.slice(0, 4) !== '|t:|'; }).join('\n') + '\n\n';
		}).join('');
		stop(host.key);
		crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)).then(function (digest) {
			host.room.send('/hostcheck ' + Array.prototype.map.call(new Uint8Array(digest), function (part) {
				return ('0' + part.toString(16)).slice(-2);
			}).join(''));
		});
	}

	function stop(key) {
		if (!hosts[key]) return;
		clearTimeout(hosts[key].timer);
		delete hosts[key];
		if (frame) frame.contentWindow.postMessage({ key: key, stop: true }, '*');
	}

	function create(room, key, setup, checked) {
		stop(key);
		var host = hosts[key] = { room: room, key: key, out: [], timer: null, sent: 0, checked: checked, ready: null };
		host.ready = spawn(key, setup);
		host.ready.then(null, function () {
			if (hosts[key] === host) fail(host, "The battle could not be loaded in its host's browser.");
		});
		return host;
	}

	window.addEventListener('message', function (event) {
		if (!frame || event.source !== frame.contentWindow || !event.data) return;
		if (event.data.ready) return ready();
		var host = hosts[event.data.key];
		if (!host) return;
		var data = event.data.data || {};
		if (event.data.crashed) return fail(host, "The battle crashed in its host's browser.");
		if (data.error) return fail(host, "The battle could not be loaded in its host's browser: " + data.error);
		if (data.synced) return finish(host, host.out);
		if (!data.chunks) return;
		host.out = host.out.concat(data.chunks);
		if (!host.checked) flush(host);
	});

	window.DexHost = {
		receive: function (room, line) {
			if (line.slice(0, 12) === '|hostbattle|') {
				create(room, room.id, JSON.parse(line.slice(12)), 0);
			} else if (line.slice(0, 11) === '|hostcheck|') {
				var check = JSON.parse(line.slice(11));
				var checker = create(room, 'check:' + room.id, check, check.chunks);
				checker.ready.then(function () {
					if (hosts[checker.key] !== checker) return;
					check.log.forEach(function (input) { post(checker.key, { line: input }); });
					post(checker.key, { sync: true });
				});
			} else if (hosts[room.id]) {
				var host = hosts[room.id];
				host.ready.then(function () {
					if (hosts[room.id] === host) post(room.id, { line: line.slice(5) });
				});
			}
		},
		stop: function (roomid) {
			stop(roomid);
			stop('check:' + roomid);
		}
	};
})(jQuery);
