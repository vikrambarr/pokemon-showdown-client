import { type AnimTable, BattleOtherAnims, BattleStatusAnims } from './battle-animations';
import { BattleMoveAnims } from './battle-animations-moves';
import { Config } from './client-main';

const FangameMoveAnims: AnimTable = {
	permafrost: {
		anim(scene, [attacker, defender]) {
			scene.showEffect('icicle', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.4,
				opacity: 0.5,
			}, {
				x: -25,
				y: defender.y - 40,
				z: defender.z,
				scale: 0.6,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('icicle', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.4,
				opacity: 0.5,
				time: 125,
			}, {
				x: +50,
				y: defender.y - 40,
				z: defender.z,
				scale: 0.6,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('icicle', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.4,
				opacity: 0.5,
				time: 250,
			}, {
				x: +30,
				y: defender.y - 45,
				z: defender.z,
				scale: 0.6,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('icicle', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.4,
				opacity: 0.5,
				time: 250,
			}, {
				x: +10,
				y: defender.y - 50,
				z: defender.z,
				scale: 0.6,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('icicle', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.4,
				opacity: 0.5,
				time: 250,
			}, {
				x: -10,
				y: defender.y - 50,
				z: defender.z,
				scale: 0.6,
				opacity: 1,
			}, 'ballistic');
		},
	},
	livewire: {
		anim(scene, [attacker, defender]) {
			scene.showEffect('lightning', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 0.5,
			}, {
				x: -25,
				y: defender.y - 40,
				z: defender.z,
				scale: 0.2,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('lightning', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 0.5,
				time: 125,
			}, {
				x: +50,
				y: defender.y - 40,
				z: defender.z,
				scale: 0.2,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('lightning', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 0.5,
				time: 250,
			}, {
				x: +30,
				y: defender.y - 45,
				z: defender.z,
				scale: 0.2,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('lightning', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 0.5,
				time: 250,
			}, {
				x: +10,
				y: defender.y - 50,
				z: defender.z,
				scale: 0.2,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('lightning', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 0.5,
				time: 250,
			}, {
				x: -10,
				y: defender.y - 50,
				z: defender.z,
				scale: 0.2,
				opacity: 1,
			}, 'ballistic');
		},
	},
	hotcoals: {
		anim(scene, [attacker, defender]) {
			scene.showEffect('fireball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 0.7,
			}, {
				x: defender.leftof(-40),
				y: defender.y - 5,
				z: defender.z,
				scale: 0.2,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('fireball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.2,
				opacity: 0.7,
				time: 75,
			}, {
				x: defender.leftof(-20),
				y: defender.y - 35,
				z: defender.z,
				scale: 0.3,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('fireball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.2,
				opacity: 0.7,
				time: 150,
			}, {
				x: defender.leftof(30),
				y: defender.y - 25,
				z: defender.z,
				scale: 0.3,
				opacity: 1,
			}, 'ballistic');
			scene.showEffect('fireball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.2,
				opacity: 0.7,
				time: 225,
			}, {
				x: defender.leftof(10),
				y: defender.y - 35,
				z: defender.z,
				scale: 0.3,
				opacity: 1,
			}, 'ballistic');
		},
	},
	decapattack: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#B84038', 700, 0.6);
			scene.showEffect('pointer', {
				x: attacker.x - 30,
				y: attacker.y - 5,
				z: attacker.z,
				scale: 0.4,
				opacity: 1,
			}, {
				x: attacker.x + 30,
				y: attacker.y - 15,
				opacity: 1,
				time: 300,
			}, 'decel', 'fade');

			if (attacker.sp.shiny) {
				scene.showEffect('iceball', {
					x: attacker.x,
					y: attacker.y - 20,
					z: attacker.z,
					scale: 0.5,
					opacity: 0.9,
					time: 600,
				}, {
					x: attacker.x,
					y: attacker.y + 20,
					opacity: 0,
					time: 950,
				}, 'decel');
				scene.showEffect('iceball', {
					x: attacker.x,
					y: attacker.y + 20,
					z: attacker.z,
					scale: 0.5,
					opacity: 0.6,
					time: 950,
				}, {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.6,
					opacity: 1,
					time: 1150,
				}, 'linear', 'explode');
				scene.showEffect('iceball', {
					x: attacker.x,
					y: attacker.y + 20,
					z: attacker.z,
					scale: 0.5,
					opacity: 0.2,
					time: 1000,
				}, {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.6,
					opacity: 0.2,
					time: 1200,
				}, 'linear', 'explode');
			} else {
				scene.showEffect('flareball', {
					x: attacker.x,
					y: attacker.y - 20,
					z: attacker.z,
					scale: 0.5,
					opacity: 0.9,
					time: 600,
				}, {
					x: attacker.x,
					y: attacker.y + 20,
					opacity: 0,
					time: 950,
				}, 'decel');
				scene.showEffect('flareball', {
					x: attacker.x,
					y: attacker.y + 20,
					z: attacker.z,
					scale: 0.5,
					opacity: 0.6,
					time: 950,
				}, {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.6,
					opacity: 1,
					time: 1150,
				}, 'linear', 'explode');
				scene.showEffect('flareball', {
					x: attacker.x,
					y: attacker.y + 20,
					z: attacker.z,
					scale: 0.5,
					opacity: 0.2,
					time: 1000,
				}, {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.6,
					opacity: 0.2,
					time: 1200,
				}, 'linear', 'explode');
			}

			defender.delay(1200);
			defender.anim({
				z: defender.behind(20),
				time: 200,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	groundingstomp: {
		anim(scene, [attacker, defender]) {
			attacker.anim({
				x: defender.x,
				y: defender.y + 80,
				z: defender.behind(-30),
				time: 400,
			}, 'ballistic');
			attacker.anim({
				x: defender.x,
				y: defender.y + 5,
				z: defender.z,
				time: 100,
			});
			attacker.anim({
				time: 500,
			}, 'ballistic2Back');
			BattleOtherAnims.kick.anim(scene, [attacker, defender]);
			scene.showEffect('wisp', {
				x: defender.x,
				y: defender.y - 30,
				z: defender.z,
				scale: 1,
				time: 450,
			}, {
				x: defender.x + 70,
				scale: 0.8,
				opacity: 0.3,
				time: 700,
			}, 'linear', 'fade');
			scene.showEffect('wisp', {
				x: defender.x,
				y: defender.y - 30,
				z: defender.z,
				scale: 1,
				time: 450,
			}, {
				x: defender.x - 70,
				scale: 0.8,
				opacity: 0.3,
				time: 700,
			}, 'linear', 'fade');
			defender.delay(450);
			defender.anim({
				y: defender.y - 30,
				z: defender.behind(20),
				yscale: 0.5,
				time: 200,
			}, 'swing');
			defender.anim({
				y: defender.y - 30,
				z: defender.behind(20),
				yscale: 0.5,
				time: 1000,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	jaggedshot: {
		anim(scene, [attacker, defender]) {
			attacker.anim({
				z: attacker.behind(15),
				time: 200,
			}, 'decel');
			attacker.anim({
				z: attacker.behind(-30),
				time: 100,
			}, 'accel');
			attacker.anim({
				z: attacker.z,
				time: 300,
			}, 'swing');
			defender.delay(1100);
			defender.anim({
				x: defender.leftof(-15),
				y: defender.y,
				z: defender.behind(15),
				time: 50,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
			scene.wait(300);
			scene.showEffect('blackwisp', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z + 50,
				scale: 0.4,
				opacity: 0,
			}, {
				x: attacker.leftof(100),
				y: attacker.y,
				z: attacker.z + 50,
				scale: 0.8,
				opacity: 0.7,
				time: 200,
			}, 'decel', 'fade');
			if (defender.isMissedPokemon) return;
			scene.showEffect('blackwisp', {
				x: attacker.leftof(100),
				y: attacker.y,
				z: attacker.z + 50,
				scale: 0.8,
				opacity: 0.7,
				time: 200,
			}, {
				x: defender.leftof(100),
				y: defender.y,
				z: defender.z,
				scale: 0.7,
				opacity: 1,
				time: 400,
			}, 'swing', 'fade');
			scene.showEffect('blackwisp', {
				x: defender.leftof(100),
				y: defender.y,
				z: defender.z,
				scale: 0.1,
				opacity: 0,
				time: 400,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 0.7,
				opacity: 1,
				time: 600,
			}, 'swing', 'explode');
		},
	},
	mistbarrage: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#009dff', 700, 0.3);

			let xf = [1, -1, 1, -1];
			let yf = [1, -1, -1, 1];
			let xf2 = [1, 0, -1, 0];
			let yf2 = [0, 1, 0, -1];

			for (let i = 0; i < 4; i++) {
				scene.showEffect('waterwisp', {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.5,
					opacity: 1,
					time: 300,
				}, {
					x: defender.x + 60 * xf[i],
					y: defender.y,
					z: defender.z + 34 * yf[i],
					scale: 1,
					opacity: 0,
					time: 1100,
				}, 'decel', 'fade');
				scene.showEffect('waterwisp', {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.5,
					opacity: 1,
					time: 300,
				}, {
					x: defender.x + 56 * xf2[i],
					y: defender.y,
					z: defender.z + 48 * yf2[i],
					scale: 1,
					opacity: 0,
					time: 1100,
				}, 'decel', 'fade');
				scene.showEffect('wisp', {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.5,
					opacity: 1,
					time: 300,
				}, {
					x: defender.x + 60 * xf[i],
					y: defender.y,
					z: defender.z + 34 * yf[i],
					scale: 1,
					opacity: 0,
					time: 1100,
				}, 'decel', 'fade');
				scene.showEffect('wisp', {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.5,
					opacity: 1,
					time: 300,
				}, {
					x: defender.x + 56 * xf2[i],
					y: defender.y,
					z: defender.z + 48 * yf2[i],
					scale: 1,
					opacity: 0,
					time: 1100,
				}, 'decel', 'fade');
			}
			scene.showEffect(attacker.sp, {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				opacity: 0.3,
				time: 50,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.behind(-5),
				time: 350,
			}, 'accel', 'fade');
			scene.showEffect(attacker.sp, {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				opacity: 0.3,
				time: 100,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.behind(-5),
				time: 400,
			}, 'accel', 'fade');
			attacker.anim({
				x: defender.x,
				y: defender.y,
				z: defender.behind(-5),
				time: 300,
			}, 'accel');
			attacker.anim({
				time: 500,
			}, 'ballistic2Back');
			defender.delay(280);
			defender.anim({
				z: defender.behind(20),
				time: 100,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	necromagic: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#AA00AA', 400, 0.6, 500);
			BattleOtherAnims.dance.anim(scene, [attacker, defender]);
			defender.delay(500);
			defender.anim({
				xscale: 0.6,
				time: 200,
			});
			defender.delay(200);
			defender.anim({
				xscale: 1,
				time: 150,
			});

			scene.showEffect('fist1', {
				x: defender.x,
				y: defender.y + 10,
				z: defender.z,
				scale: 2,
				opacity: 0.1,
				time: 500,
			}, {
				y: defender.y,
				scale: 1,
				opacity: 0.8,
				time: 900,
			}, 'decel', 'explode');
		},
	},
	shroudedblows: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#B84038', 2000, 0.6);
			scene.showEffect('fist', {
				x: attacker.leftof(-50),
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 1,
			}, {
				x: defender.leftof(-20),
				y: defender.y,
				z: defender.behind(20),
				scale: 1,
				time: 200,
			}, 'accel', 'explode');
			scene.showEffect('fist', {
				x: attacker.leftof(50),
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 1,
				time: 200,
			}, {
				x: defender.leftof(-20),
				y: defender.y,
				z: defender.behind(20),
				scale: 1,
				time: 400,
			}, 'accel', 'explode');
			scene.showEffect('fist', {
				x: attacker.leftof(-50),
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 1,
				time: 400,
			}, {
				x: defender.leftof(-20),
				y: defender.y,
				z: defender.behind(20),
				scale: 1,
				time: 600,
			}, 'accel', 'explode');
			scene.showEffect('fist', {
				x: attacker.leftof(50),
				y: attacker.y,
				z: attacker.z,
				scale: 0.1,
				opacity: 1,
				time: 600,
			}, {
				x: defender.leftof(-20),
				y: defender.y,
				z: defender.behind(20),
				scale: 1,
				time: 800,
			}, 'accel', 'explode');
			scene.showEffect('fist1', {
				x: defender.x,
				y: defender.y + 100,
				z: defender.behind(20),
				scale: 0.4,
				opacity: 1,
				time: 800,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.behind(20),
				scale: 2,
				time: 1200,
			}, 'accel', 'explode');

			defender.delay(200);
			defender.anim({
				z: defender.behind(5),
				time: 50,
			}, 'swing');
			defender.delay(150);
			defender.anim({
				z: defender.behind(10),
				time: 50,
			}, 'swing');
			defender.delay(150);
			defender.anim({
				z: defender.behind(15),
				time: 50,
			}, 'swing');
			defender.delay(150);
			defender.anim({
				z: defender.behind(20),
				time: 50,
			}, 'swing');
			defender.delay(400);
			defender.anim({
				y: defender.y - 30,
				z: defender.behind(20),
				yscale: 0.5,
				time: 200,
			}, 'swing');
			defender.delay(500);
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	subduction: {
		anim(scene, [attacker, defender]) {
			BattleOtherAnims.anger.anim(scene, [attacker, defender]);

			attacker.anim({
				y: attacker.y + 20,
				time: 175,
			}, 'swing');
			scene.$bg.animate({
				top: -90,
				bottom: 0,
			}, 175);
			attacker.anim({
				y: attacker.y,
				time: 125,
			}, 'accel');
			scene.$bg.animate({
				top: -100,
				bottom: 0,
			}, 125);
			attacker.anim({
				y: attacker.y + 40,
				time: 175,
			}, 'swing');
			scene.$bg.animate({
				top: -90,
				bottom: 0,
			}, 175);
			attacker.anim({
				y: attacker.y,
				time: 125,
			}, 'accel');
			scene.$bg.animate({
				top: -100,
				bottom: 0,
			}, 125);

			let xf = [1, -1, 1, -1];
			let yf = [1, -1, -1, 1];
			let xf2 = [1, 0, -1, 0];
			let yf2 = [0, 1, 0, -1];

			scene.backgroundEffect('#000000', 1000, 0.3);
			for (let i = 0; i < 4; i++) {
				scene.showEffect('flareball', {
					x: attacker.x,
					y: attacker.y,
					z: attacker.z,
					scale: 0.3,
					opacity: 0.8,
					time: 500,
				}, {
					x: attacker.x + 120 * xf[i],
					y: attacker.y,
					z: attacker.z + 68 * yf[i],
					scale: 0.5,
					opacity: 0,
					time: 800,
				}, 'decel', 'fade', { filter: 'hue-rotate(-15deg) brightness(0.5) saturate(0.7)' });
				scene.showEffect('flareball', {
					x: attacker.x,
					y: attacker.y,
					z: attacker.z,
					scale: 0.3,
					opacity: 0.8,
					time: 500,
				}, {
					x: attacker.x + 113 * xf2[i],
					y: attacker.y + 5,
					z: attacker.z + 97 * yf2[i],
					scale: 0.5,
					opacity: 0,
					time: 800,
				}, 'decel', 'fade', { filter: 'hue-rotate(-15deg) brightness(0.5) saturate(0.7)' });
			}

			defender.delay(500);
			defender.anim({
				y: defender.y + 100,
				opacity: 0.5,
				time: 300,
			}, 'decel');
			defender.anim({
				time: 250,
			}, 'accel');
			defender.anim({
				x: defender.x,
				y: defender.y - 30,
				yscale: 0.25,
				time: 50,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	lucky7s: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#222222', 3000, 0.4);
			scene.wait(300);
			scene.showEffect('fist1', {
				x: attacker.x,
				y: attacker.y + 70,
				z: attacker.z,
				scale: 1.2,
				opacity: 0.8,
				time: 0,
			}, {
				y: attacker.y + 120,
				scale: 1.5,
				opacity: 1,
				time: 300,
			}, 'decel', 'fade');
			scene.wait(500);
			scene.showEffect('fist1', {
				x: attacker.x,
				y: attacker.y + 120,
				z: attacker.z,
				scale: 1.5,
				opacity: 1,
				time: 0,
			}, {
				y: attacker.y + 20,
				scale: 1.6,
				opacity: 0,
				time: 300,
			}, 'accel', 'explode');

			scene.wait(300);

			scene.showEffect('wisp', {
				x: attacker.x,
				y: attacker.y + 20,
				z: attacker.z,
				scale: 2,
				opacity: 1,
				time: 0,
			}, {
				y: attacker.y,
				opacity: 1,
				time: 200,
			}, 'decel', 'fade');

			const colLeft = attacker.x - 12;
			const colRight = attacker.x + 12;
			const rowBot = attacker.y - 12;
			const rowMid = attacker.y;
			const rowTop = attacker.y + 12;
			const dotPositions = [
				{ x: colLeft, y: rowTop },
				{ x: colRight, y: rowTop },
				{ x: colLeft, y: rowMid },
				{ x: colRight, y: rowMid },
				{ x: colLeft, y: rowBot },
				{ x: colRight, y: rowBot },
			];
			for (const pos of dotPositions) {
				scene.showEffect('shadowball', {
					x: pos.x,
					y: pos.y,
					z: attacker.z + 1,
					scale: 0.1,
					opacity: 1,
					time: 200,
				}, {
					scale: 0.15,
					opacity: 1,
					time: 400,
				}, 'decel', 'fade');
			}

			scene.wait(500);

			const coinTargets = [
				{ x: defender.x + 30, y: defender.y + 20 },
				{ x: defender.x - 30, y: defender.y + 20 },
				{ x: defender.x + 20, y: defender.y - 25 },
				{ x: defender.x - 20, y: defender.y - 25 },
				{ x: defender.x + 10, y: defender.y + 10 },
				{ x: defender.x - 10, y: defender.y + 10 },
			];

			for (let i = 0; i < 6; i++) {
				scene.showEffect('electroball', {
					x: attacker.x,
					y: attacker.y,
					z: attacker.z,
					scale: 0.15,
					opacity: 1,
					time: i * 100,
				}, {
					x: coinTargets[i].x,
					y: coinTargets[i].y,
					z: defender.z,
					scale: 0.5,
					opacity: 0.2,
					time: i * 100 + 450,
				}, 'accel', 'explode');
			}

			scene.wait(1300);

			scene.showEffect('impact', {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 0.3,
				opacity: 1,
			}, {
				scale: 1.5,
				opacity: 0,
				time: 400,
			}, 'decel');

			scene.showEffect('electroball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.2,
				opacity: 1,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 0.6,
				opacity: 0.2,
				time: 300,
			}, 'linear', 'explode');

			defender.delay(3000);

			defender.anim({
				z: defender.behind(20),
				time: 150,
			}, 'swing');

			defender.anim({
				time: 150,
			}, 'swing');
		},
	},
	bitethedust: {
		anim(scene, [attacker, defender]) {
			BattleOtherAnims.bite.anim(scene, [attacker, defender]);
			BattleOtherAnims.contactattack.anim(scene, [attacker, defender]);

			let xf = [1, -1, 1, -1];
			let yf = [1, -1, -1, 1];
			let xf2 = [1, 0, -1, 0];
			let yf2 = [0, 1, 0, -1];

			for (let i = 0; i < 4; i++) {
				scene.showEffect('mudwisp', {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.5,
					opacity: 0.7,
				}, {
					x: defender.x + 30 * xf[i],
					y: defender.y,
					z: defender.z + 17 * yf[i],
					scale: 1,
					opacity: 0,
					time: 300,
				}, 'decel', 'fade');
				scene.showEffect('mudwisp', {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.5,
					opacity: 0.7,
					time: 100,
				}, {
					x: defender.x + 28 * xf2[i],
					y: defender.y,
					z: defender.z + 24 * yf2[i],
					scale: 1,
					opacity: 0,
					time: 400,
				}, 'decel', 'fade');
			}
		},
	},
	phantasmalgust: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#000000', 1350, 0.3);
			attacker.anim({
				z: attacker.behind(15),
				time: 200,
			}, 'decel');
			attacker.anim({
				z: defender.behind(-170),
				time: 100,
			}, 'accel');
			attacker.anim({
				z: attacker.z,
				time: 300,
			}, 'swing');

			scene.showEffect('shadowball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.5,
				opacity: 0.5,
				time: 275,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				time: 500,
			}, 'linear', 'explode');

			for (let i = 0; i < 4; i++) {
				scene.showEffect('shadowball', {
					x: defender.x + 50,
					y: defender.y - 35,
					z: defender.z,
					scale: 0.2,
					opacity: 1,
					time: 200 * i + 550,
				}, {
					x: defender.x - 50,
					y: defender.y,
					z: defender.z,
					scale: 0.4,
					opacity: 0.4,
					time: 200 * i + 750,
				}, 'linear', 'fade');
				scene.showEffect('shadowball', {
					x: defender.x - 50,
					y: defender.y + 35,
					z: defender.z,
					scale: 0.2,
					opacity: 1,
					time: 200 * i + 550,
				}, {
					x: defender.x + 50,
					y: defender.y,
					z: defender.z,
					scale: 0.4,
					opacity: 0.4,
					time: 200 * i + 750,
				}, 'linear', 'fade');
				scene.showEffect('shadowball', {
					x: defender.x + 50,
					y: defender.y,
					z: defender.z,
					scale: 0.2,
					opacity: 1,
					time: 200 * i + 550,
				}, {
					x: defender.x - 50,
					y: defender.y - 35,
					z: defender.z,
					scale: 0.4,
					opacity: 0.4,
					time: 200 * i + 750,
				}, 'linear', 'fade');
				scene.showEffect('shadowball', {
					x: defender.x - 50,
					y: defender.y,
					z: defender.z,
					scale: 0.2,
					opacity: 1,
					time: 200 * i + 550,
				}, {
					x: defender.x + 50,
					y: defender.y - 35,
					z: defender.z,
					scale: 0.4,
					opacity: 0.4,
					time: 200 * i + 750,
				}, 'linear', 'fade');
			}
		},
	},
	meltdown: {
		anim(scene, [attacker]) {
			scene.backgroundEffect('linear-gradient(#390000 30%, #B84038)', 1600, 0.4);
			scene.backgroundEffect('#FFFFFF', 200, 1, 1600);
			attacker.anim({ x: attacker.x - 10, time: 200 });
			attacker.anim({ x: attacker.x + 10, time: 300 });
			attacker.anim({ x: attacker.x - 10, time: 150 });
			attacker.anim({ x: attacker.x + 10, time: 150 });
			attacker.anim({ x: attacker.x, time: 150 });
			scene.showEffect('fireball', {
				x: attacker.x + 40,
				y: attacker.y,
				z: attacker.z,
				scale: 0,
				opacity: 0.6,
				time: 1300,
			}, {
				scale: 6,
				opacity: 0,
			}, 'decel');
			scene.showEffect('fireball', {
				x: attacker.x - 40,
				y: attacker.y - 20,
				z: attacker.z,
				scale: 0,
				opacity: 0.6,
				time: 1450,
			}, {
				scale: 6,
				opacity: 0,
			}, 'decel');
			scene.showEffect('fireball', {
				x: attacker.x + 10,
				y: attacker.y + 20,
				z: attacker.z,
				scale: 0,
				opacity: 0.6,
				time: 1600,
			}, {
				scale: 6,
				opacity: 0,
			}, 'decel');
			attacker.delay(450).anim({
				scale: 4,
				time: 400,
				opacity: 0,
			}, 'linear');

			for (let i = 0; i < 5; i++) {
				scene.showEffect('wisp', {
					x: attacker.x,
					y: attacker.y,
					z: attacker.z,
					scale: 0.5 + i * 0.1,
					time: 1600 + i * 200,
				}, {
					x: attacker.x,
					y: attacker.y + 60 + i * 10,
					time: 3600 + i * 200,
				}, 'ballistic', 'fade', { filter: 'hue-rotate(20deg)' });
			}

			for (let angle = 0; angle < 360; angle += 45) {
				let rad = angle * Math.PI / 180;
				for (let j = 0; j < 2; j++) {
					let radius = 40 + j * 30;
					scene.showEffect('wisp', {
						x: attacker.x,
						y: attacker.y + 80,
						z: attacker.z,
						scale: 0.7,
						time: 2300,
					}, {
						x: attacker.x + Math.cos(rad) * radius,
						y: attacker.y + 80 + Math.sin(rad) * radius * 0.3,
						time: 4250,
					}, 'ballistic', 'fade', { filter: 'hue-rotate(15deg)' });
				}
			}
			scene.wait(500);
		},
	},
	garurukick: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#009AA4', 700, 0.5);
			scene.showEffect('foot', {
				x: defender.x,
				y: defender.y - 40,
				z: defender.behind(15),
				scale: 1,
				opacity: 1,
				time: 400,
			}, {
				x: defender.x - 50,
				z: defender.behind(20),
				scale: 1.7,
				opacity: 0,
				time: 650,
			}, 'linear');

			attacker.anim({
				x: defender.leftof(20),
				y: defender.y,
				z: defender.behind(-20),
				time: 400,
			}, 'ballistic2Under');
			attacker.anim({
				x: defender.x,
				y: defender.y,
				z: defender.z,
				time: 50,
			});
			attacker.anim({
				time: 500,
			}, 'ballistic2');
			defender.delay(425);
			defender.anim({
				x: defender.leftof(-15),
				y: defender.y,
				z: defender.behind(20),
				time: 50,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');

			scene.showEffect(attacker.sp, {
				x: attacker.x,
				y: attacker.y + 30,
				z: attacker.z,
				scale: 3,
				opacity: 0.3,
				time: 50,
			}, {
				x: defender.x,
				y: defender.y + 35,
				z: defender.z,
				scale: 3.5,
				opacity: 0.1,
				time: 400,
			}, 'accel', 'fade');
		},
	},
	tartantrum: {
		anim(scene, [attacker, defender]) {
			BattleOtherAnims.anger.anim(scene, [attacker, defender]);

			attacker.anim({ y: attacker.y + 20, time: 175 }, 'swing');
			attacker.anim({ y: attacker.y, time: 100 }, 'accel');
			attacker.anim({ y: attacker.y + 30, time: 150 }, 'swing');
			attacker.anim({ y: attacker.y, time: 100 }, 'accel');

			attacker.delay(200);
			attacker.anim({
				x: defender.x,
				y: defender.y + 100,
				z: defender.behind(-30),
				time: 280,
			}, 'ballistic');
			attacker.anim({
				x: defender.x,
				y: defender.y + 5,
				z: defender.behind(10),
				time: 80,
			});

			scene.wait(560);
			scene.showEffect('fist1', {
				x: defender.x,
				y: defender.y + 60,
				z: defender.behind(-15),
				scale: 1.3,
				opacity: 0.9,
				time: 400,
			}, {
				y: defender.y - 10,
				z: defender.z,
				scale: 2.1,
				time: 500,
			}, 'accel', 'explode');

			scene.backgroundEffect('linear-gradient(#390000 30%, #B84038)', 400, 0.3);

			const xf = [1, -1, 1, -1];
			const yf = [1, -1, -1, 1];
			const xf2 = [1, 0, -1, 0];
			const yf2 = [0, 1, 0, -1];

			for (let i = 0; i < 4; i++) {
				scene.showEffect('rock3', {
					x: defender.x,
					y: defender.y - 20 + 5 * yf[i],
					z: defender.z,
					scale: 0.35,
					opacity: 0.8,
					time: 400,
				}, {
					x: defender.x + 45 * xf[i],
					y: defender.y - 20 + 5 * yf[i],
					z: defender.z + 17 * yf[i],
					scale: 0.6,
					opacity: 0,
					time: 600 + i * 30,
				}, 'decel', 'fade');

				scene.showEffect('rock3', {
					x: defender.x,
					y: defender.y - 20 + 5 * yf2[i],
					z: defender.z,
					scale: 0.3,
					opacity: 0.8,
					time: 400,
				}, {
					x: defender.x + 42 * xf2[i],
					y: defender.y - 20 + 5 * yf2[i],
					z: defender.z + 24 * yf2[i],
					scale: 0.5,
					opacity: 0,
					time: 700 + i * 30,
				}, 'decel', 'fade');
			}

			for (let i = 0; i < 3; i++) {
				scene.showEffect('mudwisp', {
					x: defender.x + i * 20 - 20,
					y: defender.y - 10,
					z: defender.z,
					scale: 0.4,
					opacity: 0.7,
					time: 500 + i * 50,
				}, {
					y: defender.y + 40,
					scale: 0.6,
					opacity: 0,
					time: 750 + i * 50,
				}, 'decel', 'fade');
			}

			defender.delay(1060);
			defender.anim({
				y: defender.y - 30,
				z: defender.behind(20),
				yscale: 0.5,
				time: 200,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');

			attacker.anim({
				time: 500,
			}, 'ballistic2Back');
		},
	},
	faengrush: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#ffb7f7', 630, 0.2);
			scene.showEffect('topbite', {
				x: defender.x,
				y: defender.y + 50,
				z: defender.z,
				scale: 0.5,
				opacity: 0,
				time: 300,
			}, {
				x: defender.x,
				y: defender.y + 10,
				z: defender.z,
				scale: 0.5,
				opacity: 1,
				time: 430,
			}, 'linear', 'fade');
			scene.showEffect('bottombite', {
				x: defender.x,
				y: defender.y - 50,
				z: defender.z,
				scale: 0.5,
				opacity: 0,
				time: 300,
			}, {
				x: defender.x,
				y: defender.y - 10,
				z: defender.z,
				scale: 0.5,
				opacity: 1,
				time: 430,
			}, 'linear', 'fade');

			scene.showEffect('wisp', {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 0.5,
				opacity: 1,
				time: 300,
			}, {
				scale: 1.2,
				opacity: 0,
				time: 430,
			}, 'decel', 'explode');
			scene.showEffect('mistball', {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 0,
				opacity: 0.4,
				time: 430,
			}, {
				scale: 2,
				opacity: 0,
				time: 680,
			}, 'linear');

			attacker.anim({
				x: defender.x,
				y: defender.y,
				z: defender.behind(-5),
				time: 300,
			}, 'accel');
			attacker.anim({
				time: 500,
			}, 'ballistic2Back');
			defender.delay(280);
			defender.anim({
				z: defender.behind(20),
				time: 100,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	pheroblast: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('linear-gradient(#223300 30%, #AADD55)', 700, 0.5);

			scene.showEffect('energyball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.2,
				opacity: 0.6,
				time: 50,
			}, {
				x: defender.x + 20,
				y: defender.y - 10,
				z: defender.z,
				scale: 0.4,
				opacity: 0.2,
				time: 250,
			}, 'linear', 'explode');

			scene.showEffect('electroball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.2,
				opacity: 0.6,
				time: 150,
			}, {
				x: defender.x - 25,
				y: defender.y + 20,
				z: defender.z,
				scale: 0.4,
				opacity: 0.2,
				time: 350,
			}, 'linear', 'explode');
			scene.showEffect('electroball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.3,
				opacity: 0.6,
				time: 100,
			}, {
				x: defender.x + 10,
				y: defender.y,
				z: defender.z + 30,
				scale: 0.6,
				opacity: 0.2,
				time: 400,
			}, 'decel', 'fade');

			scene.showEffect('energyball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.3,
				opacity: 0.6,
				time: 200,
			}, {
				x: defender.x - 20,
				y: defender.y - 10,
				z: defender.z - 20,
				scale: 0.6,
				opacity: 0.2,
				time: 500,
			}, 'decel', 'fade');

			scene.showEffect('web', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.7,
				opacity: 0.5,
				time: 250,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 1.2,
				opacity: 0.3,
				time: 500,
			}, 'ballistic', 'explode');

			defender.delay(200);
			for (let i = 0; i < 5; i++) {
				defender.anim({
					x: defender.x + (i % 2 === 0 ? -4 : 4),
					z: defender.behind(5),
					time: 60,
				}, 'swing');
			}
			defender.anim({ time: 150 }, 'swing');
		},
	},
	throwingknives: {
		anim(scene, [attacker, defender]) {
			scene.showEffect('greenmetal2', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.7,
				opacity: 0.6,
			}, {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				opacity: 0.6,
				time: 450,
			}, 'linear', 'fade');
			for (let i = 0; i < 3; i++) {
				let mult = 1;
				if (i === 1) {
					mult = 5;
				} else if (i === 2) {
					mult = 3;
				}
				scene.showEffect('shine', {
					x: attacker.x + i * 10,
					y: attacker.y,
					z: attacker.z,
					scale: 0.3,
					opacity: 0.6,
				}, {
					x: attacker.x + i * 10,
					y: attacker.y + 15 + mult * 5,
					z: attacker.z,
					opacity: 0.4,
					time: 300,
				}, 'linear', 'fade');
			}
			scene.showEffect('greenmetal2', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.7,
				opacity: 0.6,
				time: 450,
			}, {
				x: defender.behindx(50),
				y: defender.behindy(-50),
				z: defender.z,
				opacity: 0.6,
				time: 650,
			}, 'linear', 'explode');
			scene.showEffect('rightslash', {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 0.5,
				opacity: 1,
				time: 700,
			}, {
				scale: 1,
				opacity: 0,
				time: 1000,
			}, 'linear', 'fade');
		},
	},
	pumpup: {
		anim(scene, [attacker, defender]) {
			defender.anim({
				xscale: 0.6,
				yscale: 1.2,
				time: 200,
			});
			defender.delay(200);
			defender.anim({
				xscale: 1,
				yscale: 1,
				time: 150,
			});

			let xf = [1, -1, 1, -1];
			let yf = [1, -1, -1, 1];

			for (let i = 0; i < 4; i++) {
				scene.showEffect('waterwisp', {
					x: attacker.x,
					y: attacker.y,
					z: attacker.z,
					scale: 0.2,
					opacity: 0.7,
					time: 150,
				}, {
					x: attacker.x + 30 * xf[i],
					y: attacker.y + 15,
					z: attacker.z + 17 * yf[i],
					scale: 0.5,
					opacity: 0,
					time: 450,
				}, 'ballistic', 'fade');
			}
		},
	},
	shockbombs: {
		anim(scene, [attacker, defender]) {
			scene.showEffect('electroball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.6,
				opacity: 0.4,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 0.6,
				opacity: 1,
				time: 600,
			}, 'ballistic', 'explode');
		},
	},
	solarflare: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect(`url('https://${Config.routes.client}/fx/weather-sunnyday.jpg')`, 1500, 0.5);
			scene.showEffect('moon', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0.2,
				opacity: 0.8,
			}, {
				scale: 1,
				time: 500,
			}, 'linear', 'explode');

			let xf = [1, -1, 1, -1];
			let yf = [1, -1, -1, 1];
			let xf2 = [1, 0, -1, 0];
			let yf2 = [0, 1, 0, -1];

			scene.showEffect('electroball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 1,
				opacity: 0.4,
				time: 500,
			}, {
				scale: 8,
				opacity: 0.1,
				time: 1100,
			}, 'linear', 'fade');
			if (attacker.sp.shiny) {
				for (let i = 0; i < 4; i++) {
					scene.showEffect('iceball', {
						x: attacker.x,
						y: attacker.y,
						z: attacker.behind(-5),
						scale: 0.5,
						opacity: 1,
						time: 500,
					}, {
						x: defender.x + 240 * xf[i],
						y: defender.y,
						z: defender.z + 137 * yf[i],
						opacity: 0,
						time: 1100,
					}, 'decel');
					scene.showEffect('mistball', {
						x: attacker.x,
						y: attacker.y,
						z: attacker.behind(-5),
						scale: 0.5,
						opacity: 1,
						time: 500,
					}, {
						x: defender.x + 339 * xf2[i],
						y: defender.y + 10,
						z: defender.z + 194 * yf2[i],
						scale: 1,
						opacity: 0,
						time: 1100,
					}, 'decel');
				}
			} else {
				for (let i = 0; i < 4; i++) {
					scene.showEffect('electroball', {
						x: attacker.x,
						y: attacker.y,
						z: attacker.behind(-5),
						scale: 0.5,
						opacity: 1,
						time: 500,
					}, {
						x: defender.x + 240 * xf[i],
						y: defender.y,
						z: defender.z + 137 * yf[i],
						opacity: 0,
						time: 1100,
					}, 'decel');
					scene.showEffect('iceball', {
						x: attacker.x,
						y: attacker.y,
						z: attacker.behind(-5),
						scale: 0.5,
						opacity: 1,
						time: 500,
					}, {
						x: defender.x + 339 * xf2[i],
						y: defender.y + 10,
						z: defender.z + 194 * yf2[i],
						scale: 1,
						opacity: 0,
						time: 1100,
					}, 'decel', '', { filter: 'hue-rotate(30deg) brightness(0.75) saturation(1.5)' });
				}
			}
			defender.delay(680);
			defender.anim({
				z: defender.behind(20),
				time: 100,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	severedsidearm: {
		anim(scene, [attacker, defender]) {
			scene.showEffect('rightslash', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 1,
				opacity: 0.5,
			}, {
				opacity: 1,
				time: 300,
			}, 'linear', 'explode');
			scene.showEffect('leftslash', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 1,
				opacity: 0.5,
			}, {
				opacity: 1,
				time: 300,
			}, 'linear', 'explode');
			scene.showEffect('iceball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 1,
				opacity: 1,
			}, {
				opacity: 0.5,
				time: 300,
			}, 'linear', 'explode');

			for (let i = 0; i < 6; i++) {
				scene.showEffect('electroball', {
					x: attacker.x,
					y: attacker.y,
					z: attacker.z,
					scale: 0.3,
					opacity: 1,
					time: 500,
				}, {
					x: defender.x,
					y: defender.y,
					z: defender.z,
					scale: 0.6,
					opacity: 0.2,
					time: 650,
				}, 'accel', 'explode');
			}

			defender.delay(650);
			defender.anim({
				z: defender.behind(10),
				time: 200,
			}, 'swing');
			defender.anim({
				time: 300,
			}, 'swing');
		},
	},
	venomousroar: {
		anim(scene, [attacker, defender]) {
			attacker.anim({
				xscale: 0.6,
				yscale: 1.2,
				time: 200,
			});
			attacker.delay(150);
			attacker.anim({
				xscale: 1,
				yscale: 1,
				time: 150,
			});

			scene.showEffect('shadowball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0,
				opacity: 0.5,
				time: 100,
			}, {
				z: attacker.behind(-50),
				scale: 7,
				opacity: 0,
				time: 500,
			}, 'linear');
			scene.showEffect('shadowball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0,
				opacity: 0.5,
				time: 250,
			}, {
				z: attacker.behind(-50),
				scale: 7,
				opacity: 0,
				time: 700,
			}, 'linear');
			scene.showEffect('shadowball', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 0,
				opacity: 0.5,
				time: 400,
			}, {
				z: attacker.behind(-50),
				scale: 7,
				opacity: 0,
				time: 1100,
			}, 'linear');

			scene.showEffect('purplewisp', {
				x: defender.x + 40,
				y: defender.y + 30,
				z: defender.z,
				scale: 0.8,
				opacity: 0.5,
				time: 600,
			}, {
				y: defender.y + 60,
				opacity: 0,
				time: 1000,
			}, 'accel');
			scene.showEffect('purplewisp', {
				x: defender.x - 40,
				y: defender.y + 30,
				z: defender.z,
				scale: 0.8,
				opacity: 0.5,
				time: 800,
			}, {
				y: defender.y + 60,
				opacity: 0,
				time: 1200,
			}, 'accel');
			scene.showEffect('purplewisp', {
				x: defender.x,
				y: defender.y + 40,
				z: defender.z,
				scale: 0.8,
				opacity: 0.5,
				time: 1000,
			}, {
				y: defender.y + 60,
				opacity: 0,
				time: 1400,
			}, 'accel');
		},
	},
	shadowbound: {
		anim(scene, [attacker, defender]) {
			scene.backgroundEffect('#550000', 250, 0.3);
			scene.backgroundEffect('#000000', 250, 0.2, 1100);
			scene.showEffect('shadowball', {
				x: attacker.x,
				y: attacker.y - 35,
				z: attacker.z,
				scale: 0.6,
				opacity: 0.4,
				time: 0,
			}, {
				x: attacker.x,
				y: attacker.y - 35,
				z: attacker.z,
				scale: 1.2,
				opacity: 0,
				time: 1000,
			}, 'decel');
			scene.showEffect('shadowball', {
				x: attacker.x,
				y: attacker.y - 35,
				z: attacker.z,
				scale: 0.6,
				opacity: 0.4,
				time: 200,
			}, {
				x: defender.x,
				y: defender.y - 35,
				z: defender.z,
				scale: 1.2,
				opacity: 0,
				time: 600,
			}, 'decel');
			scene.showEffect('shadowball', {
				x: defender.x,
				y: defender.y - 35,
				z: defender.z,
				scale: 0.6,
				opacity: 0.4,
				time: 600,
			}, {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 1.2,
				opacity: 0,
				time: 1000,
			}, 'decel');

			scene.showEffect('rightslash', {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 1,
				opacity: 0.5,
				time: 800,
			}, {
				opacity: 1,
				time: 1100,
			}, 'linear', 'explode');
			scene.showEffect('leftslash', {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 1,
				opacity: 0.5,
				time: 800,
			}, {
				opacity: 1,
				time: 1100,
			}, 'linear', 'explode');
			scene.showEffect('iceball', {
				x: defender.x,
				y: defender.y,
				z: defender.z,
				scale: 1,
				opacity: 1,
				time: 800,
			}, {
				opacity: 0.5,
				time: 1100,
			}, 'linear', 'explode');
		},
	},
};
Object.assign(BattleMoveAnims, FangameMoveAnims);

const FangameStatusAnims: AnimTable = {
	frb: {
		anim(scene, [attacker]) {
			scene.showEffect('icicle', {
				x: attacker.x - 30,
				y: attacker.y,
				z: attacker.z,
				scale: 0.5,
				opacity: 0.5,
				time: 200,
			}, {
				scale: 0.9,
				opacity: 0,
				time: 600,
			}, 'linear', 'fade');
			scene.showEffect('icicle', {
				x: attacker.x,
				y: attacker.y - 30,
				z: attacker.z,
				scale: 0.5,
				opacity: 0.5,
				time: 300,
			}, {
				scale: 0.9,
				opacity: 0,
				time: 650,
			}, 'linear', 'fade');
			scene.showEffect('icicle', {
				x: attacker.x + 15,
				y: attacker.y,
				z: attacker.z,
				scale: 0.5,
				opacity: 0.5,
				time: 400,
			}, {
				scale: 0.9,
				opacity: 0,
				time: 700,
			}, 'linear', 'fade');
			scene.showEffect('wisp', {
				x: attacker.x,
				y: attacker.y,
				z: attacker.z,
				scale: 1,
				opacity: 0.5,
			}, {
				scale: 3,
				opacity: 0,
				time: 600,
			}, 'linear', 'fade');
		},
	},
};
Object.assign(BattleStatusAnims, FangameStatusAnims);

BattleMoveAnims['boxin'] = { anim: BattleMoveAnims['block'].anim };
BattleMoveAnims['runtimeexception'] = { anim: BattleMoveAnims['shiftgear'].anim };
BattleMoveAnims['fibregraft'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['focusenergy'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['wish'].anim(scene, [attacker, attacker]);
	},
};
BattleMoveAnims['bloomsday'] = { anim: BattleMoveAnims['bloomdoom'].anim };
BattleMoveAnims['deserttempest'] = { anim: BattleMoveAnims['powergem'].anim };
BattleMoveAnims['bulwark'] = { anim: BattleMoveAnims['wideguard'].anim };
BattleMoveAnims['pixietrick'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['wish'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['psychocut'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['mudslide'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['earthquake'].anim(scene, [attacker, defender]);
		BattleMoveAnims['earthquake'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['packin'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['recover'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['aquaring'].anim(scene, [attacker, attacker]);
	},
};
BattleMoveAnims['heal'] = { anim: BattleMoveAnims['healpulse'].anim };
BattleMoveAnims['hyperheal'] = { anim: BattleMoveAnims['healpulse'].anim };
BattleMoveAnims['fullheal'] = { anim: BattleMoveAnims['healpulse'].anim };
BattleMoveAnims['foulstrike'] = { anim: BattleMoveAnims['behemothblade'].anim };
BattleMoveAnims['sirensong'] = { anim: BattleMoveAnims['hypervoice'].anim };
BattleMoveAnims['mindwipe'] = { anim: BattleMoveAnims['confusion'].anim };
BattleMoveAnims['twingust'] = { anim: BattleMoveAnims['aeroblast'].anim };
BattleMoveAnims['currencyflow'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['payday'].anim(scene, [attacker, defender]);
		BattleMoveAnims['earthpower'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['rocketgrab'] = { anim: BattleMoveAnims['pursuit'].anim };
BattleMoveAnims['jumpship'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['recover'].anim(scene, [attacker, defender]);
		BattleMoveAnims['shiftgear'].anim(scene, [attacker, defender]);
		BattleMoveAnims['recover'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['moltenglaze'] = { anim: BattleMoveAnims['tarshot'].anim };
BattleMoveAnims['psychobarrage'] = { anim: BattleMoveAnims['astralbarrage'].anim };
BattleMoveAnims['severingwind'] = { anim: BattleMoveAnims['aircutter'].anim };
BattleMoveAnims['mindtrap'] = { anim: BattleMoveAnims['lockon'].anim };
BattleMoveAnims['megatonslice'] = { anim: BattleMoveAnims['corkscrewcrash'].anim };
BattleMoveAnims['lycanpounce'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['breakneckblitz'].anim(scene, [attacker, defender]);
		BattleMoveAnims['alloutpummeling'].anim(scene, [attacker, defender]);
		BattleMoveAnims['supersonicskystrike'].anim(scene, [attacker, defender]);
		BattleMoveAnims['aciddownpour'].anim(scene, [attacker, defender]);
		BattleMoveAnims['tectonicrage'].anim(scene, [attacker, defender]);
		BattleMoveAnims['continentalcrush'].anim(scene, [attacker, defender]);
		BattleMoveAnims['savagespinout'].anim(scene, [attacker, defender]);
		BattleMoveAnims['neverendingnightmare'].anim(scene, [attacker, defender]);
		BattleMoveAnims['corkscrewcrash'].anim(scene, [attacker, defender]);
		BattleMoveAnims['infernooverdrive'].anim(scene, [attacker, defender]);
		BattleMoveAnims['hydrovortex'].anim(scene, [attacker, defender]);
		BattleMoveAnims['bloomdoom'].anim(scene, [attacker, defender]);
		BattleMoveAnims['gigavolthavoc'].anim(scene, [attacker, defender]);
		BattleMoveAnims['shatteredpsyche'].anim(scene, [attacker, defender]);
		BattleMoveAnims['subzeroslammer'].anim(scene, [attacker, defender]);
		BattleMoveAnims['devastatingdrake'].anim(scene, [attacker, defender]);
		BattleMoveAnims['blackholeeclipse'].anim(scene, [attacker, defender]);
		BattleMoveAnims['twinkletackle'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['spudmortar'] = { anim: BattleMoveAnims['doomdesire'].anim };
BattleMoveAnims['bloominggrace'] = {
	anim: BattleMoveAnims['synthesis'].anim,
	prepareAnim: BattleMoveAnims['geomancy'].prepareAnim,
};
BattleMoveAnims['flockshock'] = { anim: BattleMoveAnims['futuresight'].anim };

BattleMoveAnims['achillesheel'] = { anim: BattleMoveAnims['lowkick'].anim };
BattleMoveAnims['ancientroar'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['hypervoice'].anim(scene, [attacker, defender]);
		BattleMoveAnims['earthpower'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['corrode'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['corrosivegas'].anim(scene, [attacker, defender]);
		BattleMoveAnims['sludgewave'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['crystalrush'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['honeclaws'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['headsmash'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['darkmatter'] = { anim: BattleMoveAnims['blackholeeclipse'].anim };
BattleMoveAnims['dracojet'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['dragondance'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['aquajet'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['dragonify'] = { anim: BattleMoveAnims['soak'].anim };
BattleMoveAnims['drakonvoice'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['spacialrend'].anim(scene, [attacker, defender]);
		BattleMoveAnims['hypervoice'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['jetstream'] = { anim: BattleMoveAnims['tailwind'].anim };
BattleMoveAnims['lunarcannon'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['darkpulse'].anim(scene, [attacker, defender]);
		BattleMoveAnims['ruination'].anim(scene, [attacker, defender]);
	},
	prepareAnim: BattleMoveAnims['geomancy'].prepareAnim,
};
BattleMoveAnims['medusaray'] = { anim: BattleMoveAnims['glare'].anim };
BattleMoveAnims['nanorepair'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['shiftgear'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['recover'].anim(scene, [attacker, attacker]);
	},
};
BattleMoveAnims['newmoon'] = { anim: BattleMoveAnims['raindance'].anim };
BattleMoveAnims['retrograde'] = { anim: BattleMoveAnims['painsplit'].anim };
BattleMoveAnims['spiritaway'] = { anim: BattleMoveAnims['skydrop'].anim };
BattleMoveAnims['wildfire'] = { anim: BattleMoveAnims['incinerate'].anim };
BattleMoveAnims['wormhole'] = { anim: BattleMoveAnims['dive'].anim };
BattleMoveAnims['zombiestrike'] = { anim: BattleMoveAnims['shadowpunch'].anim };

BattleMoveAnims['atomicpunch'] = { anim: BattleMoveAnims['shadowpunch'].anim };
BattleMoveAnims['causticbreath'] = { anim: BattleMoveAnims['dragonbreath'].anim };
BattleMoveAnims['coralbreak'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['shellsmash'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['scald'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['drainlife'] = { anim: BattleMoveAnims['leechlife'].anim };
BattleMoveAnims['expunge'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['recover'].anim(scene, [defender, defender]);
		BattleMoveAnims['poisongas'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['fallout'] = { anim: BattleMoveAnims['raindance'].anim };
BattleMoveAnims['fissionburst'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['thousandwaves'].anim(scene, [attacker, defender]);
		BattleMoveAnims['explosion'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['flameimpact'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['flamecharge'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['gammaray'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['energyball'].anim(scene, [attacker, defender]);
		BattleMoveAnims['energyball'].anim(scene, [attacker, defender]);
		BattleMoveAnims['energyball'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['gemstoneglimmer'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['honeclaws'].anim(scene, [attacker, attacker]);
		BattleMoveAnims['powergem'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['getlucky'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['psychic'].anim(scene, [attacker, defender]);
		BattleMoveAnims['chargebeam'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['goldenfist'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['payday'].anim(scene, [attacker, defender]);
		BattleMoveAnims['machpunch'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['halflife'] = { anim: BattleMoveAnims['ruination'].anim };
BattleMoveAnims['infernalblade'] = { anim: BattleMoveAnims['slash'].anim };
BattleMoveAnims['instantcrush'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['hypervoice'].anim(scene, [attacker, defender]);
		BattleMoveAnims['psychic'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['laserpulse'] = { anim: BattleMoveAnims['triattack'].anim };
BattleMoveAnims['metalcruncher'] = { anim: BattleMoveAnims['crunch'].anim };
BattleMoveAnims['metalwhip'] = { anim: BattleMoveAnims['gyroball'].anim };
BattleMoveAnims['nuclearslash'] = { anim: BattleMoveAnims['slash'].anim };
BattleMoveAnims['nuclearwaste'] = { anim: BattleMoveAnims['toxic'].anim };
BattleMoveAnims['nuclearwind'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['whirlwind'].anim(scene, [attacker, defender]);
		BattleMoveAnims['aircutter'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['oceanswrath'] = { anim: BattleMoveAnims['originpulse'].anim };
BattleMoveAnims['protonbeam'] = {
	anim(scene, [attacker, defender]) {
		BattleMoveAnims['hyperbeam'].anim(scene, [attacker, defender]);
	},
};
BattleMoveAnims['quantumleap'] = {
	anim: BattleMoveAnims['dive'].anim,
	prepareAnim: BattleMoveAnims['shadowforce'].prepareAnim,
};
BattleMoveAnims['radioacid'] = { anim: BattleMoveAnims['acid'].anim };
BattleMoveAnims['skyfall'] = { anim: BattleMoveAnims['bravebird'].anim };
BattleMoveAnims['suddenstrike'] = { anim: BattleMoveAnims['shadowpunch'].anim };
BattleMoveAnims['thunderstorm'] = { anim: BattleMoveAnims['raindance'].anim };
