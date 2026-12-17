(function ($) {
	var BOOT = [
		"var workers = {};",
		"addEventListener('message', function (event) {",
		"\tif (event.source !== parent) return;",
		"\tvar data = event.data;",
		"\tif (data.bundle) {",
		"\t\tvar worker = workers[data.key] = new Worker(URL.createObjectURL(new Blob([data.bundle], { type: 'text/javascript' })));",
		"\t\tworker.onmessage = function (e) { parent.postMessage({ key: data.key, chunks: e.data.chunks }, '*'); };",
		"\t\tworker.onerror = function () { parent.postMessage({ key: data.key, crashed: true }, '*'); };",
		"\t} else if (data.stop) {",
		"\t\tif (workers[data.key]) workers[data.key].terminate();",
		"\t\tdelete workers[data.key];",
		"\t} else if (workers[data.key]) {",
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

	function flush(host) {
		if (host.timer || !host.out.length) return;
		var chunks = [host.out.shift()];
		while (host.out.length && JSON.stringify(chunks).length + host.out[0].length < MAX_SEND) chunks.push(host.out.shift());
		host.room.send('/hostbattle ' + JSON.stringify(chunks));
		if (chunks[chunks.length - 1].slice(0, 4) === 'end\n') return stop(host.room.id);
		host.timer = setTimeout(function () {
			host.timer = null;
			flush(host);
		}, SEND_INTERVAL);
	}

	function fail(host, message) {
		host.out.push('update\n|-message|' + message, 'end\n{}');
		flush(host);
	}

	function stop(roomid) {
		if (!hosts[roomid]) return;
		clearTimeout(hosts[roomid].timer);
		delete hosts[roomid];
		if (frame) frame.contentWindow.postMessage({ key: roomid, stop: true }, '*');
	}

	window.addEventListener('message', function (event) {
		if (!frame || event.source !== frame.contentWindow || !event.data) return;
		if (event.data.ready) return ready();
		var host = hosts[event.data.key];
		if (!host) return;
		if (event.data.crashed) return fail(host, "The battle crashed in its host's browser.");
		host.out = host.out.concat(event.data.chunks);
		flush(host);
	});

	window.DexHost = {
		receive: function (room, line) {
			if (line.slice(0, 12) === '|hostbattle|') {
				var setup = JSON.parse(line.slice(12));
				stop(room.id);
				var created = hosts[room.id] = { room: room, out: [], timer: null, ready: null };
				created.ready = start().then(function () {
					return Promise.all([
						fetchText(Dex.resourcePrefix + 'simbundle/index.json').then(function (text) {
							var name = JSON.parse(text)['host/' + setup.engine];
							if (!name) throw new Error("No sim bundle found for " + setup.engine + ".");
							return fetchText(Dex.resourcePrefix + 'simbundle/' + name);
						}),
						layersOf(setup.hash, {}),
						fetchText(Dex.resourcePrefix + 'dexdata/' + setup.mod + '.json')
					]);
				}).then(function (parts) {
					frame.contentWindow.postMessage({ key: room.id, bundle: parts[0] }, '*');
					frame.contentWindow.postMessage({ key: room.id, message: {
						setup: { hash: setup.hash, engine: setup.engine, mod: setup.mod, layers: parts[1], scripts: JSON.parse(parts[2]) }
					} }, '*');
				});
				created.ready.then(null, function () {
					fail(created, "The battle could not be loaded in its host's browser.");
				});
				return;
			}
			var host = hosts[room.id];
			if (!host) return;
			host.ready.then(function () {
				frame.contentWindow.postMessage({ key: room.id, message: { line: line.slice(5) } }, '*');
			});
		},
		stop: stop
	};
})(jQuery);
