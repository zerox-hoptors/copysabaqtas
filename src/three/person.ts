// A person in a Kazakh robe, fur hat and boots, shaped by scripts/beasts/human.py from the CC0 MakeHuman body.
import * as THREE from 'three';
import { flesh, picture, rig, type Joint } from './beast';
import { mat, mesh, stuff } from './stage';

const J = ([['hips', -1, -.031, .881, 0], ['spine', 0, .015, 1.003, 0], ['chest', 1, .026, 1.096, 0], ['neck', 2, .007, 1.406, 0], ['head', 3, .016, 1.514, 0]] as Joint[]).concat(
  ([['arm', 2, .015, 1.341, .168], ['fore', 5, .013, 1.166, .313], ['hand', 7, .176, 1.062, .431], ['thigh', 0, .012, .865, .11], ['shin', 11, .032, .447, .158], ['foot', 13, -.001, .072, .22]] as Joint[]).flatMap(([n, p, x, y, z]) => [[n + 'L', p, x, y, z], [n + 'R', p > 4 ? p + 1 : p, x, y, -z]] as Joint[]));
const at = (n: string) => { const j = J.find(q => q[0] === n)!; return new THREE.Vector3(j[2], j[3], j[4]) };
const REST: Record<string, THREE.Vector3> = Object.fromEntries((['L', 'R'] as const).flatMap(s => [['arm', 'fore'], ['fore', 'hand'], ['thigh', 'shin'], ['shin', 'foot']].map(([a, b]) => [a + s, at(b + s).sub(at(a + s)).normalize()] as const)));

// The cut of the clothes: robe, gold edges, belt with plates, boots, fur.
const CUT = `
  vec3 q = vRest; float az = abs(q.z), px = max(fwidth(q.y), .0008), by = .9813, hx = q.x - .016, hy = q.y - 1.6293;
  float hat = step(1.44, q.y) * step(-.16, hy) * step(length(vec2(hx, q.z)), .2), crown = hat * step(.088 + -max(hx, 0.) * .06 - .006, hy), arm = step(.2, az) * step(.95, q.y);
  vec3 el = vec3(.013, 1.166, .313), wr = vec3(.176, 1.062, .431); float t = dot(vec3(q.xy, az) - el, wr - el) / dot(wr - el, wr - el), ang = atan(q.z, q.x);
  float boots = 1. - smoothstep(.417 - px, .417 + px, q.y), belt = (1. - smoothstep(.028 - px, .028 + px, abs(q.y - by))) * step(az, .2), trousers = (1. - step(.572, q.y)) * (1. - boots);
  float line = q.y > by ? q.z - .09 * clamp((q.y - by) / .36, 0., 1.) + .045 : q.z + .045, dl = abs(line);
  float front = step(.02, q.x) * step(.56, q.y) * step(q.y, 1.4) * (1. - arm) * (1. - smoothstep(.022 - px, .022 + px, dl)), coll = step(length(q.xz), .115) * step(1.385, q.y) * (1. - hat);
  float cuff = arm * smoothstep(.78, .79, t) * step(t, 1.05), hem = step(.55, q.y) * (1. - smoothstep(.605 - px, .605 + px, q.y)) * (1. - boots);
  float robe = (1. - hat * (1. - crown)) * (1. - boots) * (1. - belt) * (1. - trousers), trim = max(max(front, coll), max(cuff, hem)) * robe;
  // A running horn pattern inside the gold edge
  float along = front > .5 ? q.y : cuff > .5 ? atan(q.y - 1.08, q.x - .16) * .07 : ang * .2, over = front > .5 ? line / .022 : cuff > .5 ? (t - .9) * 9. : hem > .5 ? (q.y - .58) / .024 : (q.y - 1.43) * 22.;
  float horn = smoothstep(.28, .12, abs(length(vec2(fract(along * 26.) - .5, over * .42)) - .26)) * step(abs(over), .78), seam = crown * (1. - smoothstep(.1, .14, abs(sin(atan(q.z, hx) * 2.))));
  float plate = belt * smoothstep(.3, .36, cos(ang * 9.)), fur = hat * (1. - crown);
  vec3 gold = vec3(.72, .47, .13), c = robeC;
  c = mix(c, gold, max(trim, seam)); c = mix(c, robeC * .35, trim * horn);
  float weave = skinH > 0. ? .82 + .2 * skinH : 1.;
  c = mix(c, vec3(.045, .03, .024), trousers); c = mix(c, vec3(.075, .032, .016), boots); c = mix(c, vec3(.05, .022, .012), belt); c = mix(c, vec3(.8, .62, .3), plate);
  if (fur > .5) { float a = atan(q.z, hx) * 60., n = sin(a + sin(q.y * 61. + a * .31) * 1.7) * sin(q.y * 47. + sin(a * .37) * 2.3), h = sin(a * 5.3 + sin(q.y * 83.) * 2.) * .5 + .5, far = clamp(fwidth(a) * 3., 0., 1.); h = mix(h, .5, far); c = mix(vec3(.06, .028, .014), vec3(.30, .165, .08), clamp(.42 + n * .16 + h * .3, 0., 1.)); skinH = .5 + n * .25 + h * .3 * (1. - far); weave = 1.; }
  diffuseColor.rgb *= c * weave; skinH += max(trim * (1. + horn * .5), plate * 1.4) + boots * .1;
  skinR = mix(.86, .5, max(trim * .7, boots)); skinR = mix(skinR, .3, plate); skinM = plate * .9;
  // Folds: long ones in the skirt, slanting ones where the sleeves and the waist bend
  float cloth = robe * (1. - crown), skirt = cloth * (1. - arm) * smoothstep(by - .03, .62, q.y), wst = cloth * (1. - arm) * exp(-pow((q.y - by - .05) * 9., 2.)), slv = arm * robe;
  skinF = skirt * .55 * sin(ang * 13. + sin(ang * 5. + 1.) * 1.6 + q.y * 3.) + wst * .3 * sin(ang * 23. + q.y * 30. + sin(ang * 7.) * 2.) + slv * .17 * sin(t * 30. + sin(ang * 3. + t * 9.) * 1.8 + q.z * 40.) + cloth * (1. - arm) * .1 * sin(q.y * 34. + abs(q.z) * 46. + sin(q.z * 30.)) * smoothstep(1.05, 1.2, q.y);
  diffuseColor.rgb *= 1. + .10 * clamp(skinF * 2., -1., 1.);`;

export type Way = readonly [x: number, y: number, z: number];
/** Faces +x, stands on y = 0, 1.7 m tall without the hat. */
export function createPerson(o: { chapan: number; far?: boolean }) {
  const root = new THREE.Group(), { bones, by, skeleton } = rig(J), bone = skeleton(), skin = new THREE.MeshStandardMaterial({ roughness: .55, vertexColors: true, visible: false });
  root.add(bones[0]);
  picture('face.webp', t => { skin.map = t; skin.visible = true; skin.needsUpdate = true });
  flesh(o.far ? 'person-far' : 'person', root, bone, skin, (_a, _b, _c, ao, c) => c.setScalar(.45 + .55 * ao));
  flesh(o.far ? 'clothes-far' : 'clothes', root, bone, stuff('cloth', 0xffffff, .16, { vertexColors: true, bump: .8, paint: { key: 'cut', code: CUT, head: 'uniform vec3 robeC;', uniforms: { robeC: { value: new THREE.Color(o.chapan).multiplyScalar(.52) } } } }), (_a, _b, _c, ao, c) => c.setScalar(.35 + .65 * ao));
  const white = mat(0xd8d2ca, { roughness: .15 }), iris = mat(0x1a0d07, { roughness: .1 });
  for (const s of [1, -1]) by.head.add(mesh(new THREE.SphereGeometry(.0118, 14, 10), white, .1245 - .016, 1.5452 - 1.514, .0308 * s, false), mesh(new THREE.SphereGeometry(.0072, 12, 8), iris, .1305 - .016, 1.5452 - 1.514, .0305 * s, false));
  const world: Record<string, THREE.Quaternion> = {}, q = new THREE.Quaternion(), v = new THREE.Vector3(), I = new THREE.Quaternion();
  const chain: Record<string, string> = { arm: 'chest', fore: 'arm', thigh: 'hips', shin: 'thigh' };
  /** Turns a limb so that it points to `way`, in the person's own space. */
  const aim = (name: string, way: Way) => {
    const part = name.slice(0, -1), up = chain[part], parent = up === 'chest' || up === 'hips' ? (up === 'chest' ? q.copy(by.hips.quaternion).multiply(by.spine.quaternion).multiply(by.chest.quaternion).clone() : by.hips.quaternion.clone()) : (world[up + name.slice(-1)] ?? I);
    const w = (world[name] ??= new THREE.Quaternion()).setFromUnitVectors(REST[name], v.set(...way).normalize());
    by[name].quaternion.copy(parent).invert().multiply(w);
  };
  const both = (part: 'arm' | 'fore' | 'thigh' | 'shin', [x, y, z]: Way) => { aim(part + 'L', [x, y, z]); aim(part + 'R', [x, y, -z]) };
  return {
    root, by, aim, both,
    ride(phase: number, power: number) {
      const b = Math.sin(phase + 1.2) * power;
      by.hips.position.y = .881 + (.05 + .045 * b) * power; by.hips.rotation.z = -.12 - .3 * power; by.spine.rotation.z = -.05 - .16 * power; by.chest.rotation.z = -.04 - .1 * power + .03 * b; by.neck.rotation.z = .1 + .22 * power; by.head.rotation.z = .08 + .22 * power;
      both('thigh', [.62, -.62 - .1 * power, .5]); both('shin', [-.2 - .25 * power, -1, .02]); by.footL.rotation.set(0, -.25, .22 + .2 * power); by.footR.rotation.set(0, .25, .22 + .2 * power);
      both('arm', [.42 + .1 * power, -.85, .16]); both('fore', [.92, .02 + .1 * b, -.42]); by.handL.rotation.set(.5, .3, 0); by.handR.rotation.set(-.5, -.3, 0);
    },
    /** Walking or standing: `power` 0..1. */
    walk(phase: number, power: number) {
      const s = Math.sin(phase), c = Math.cos(phase);
      by.hips.position.y = .881 + (Math.abs(c) * .03 - .03) * power; by.hips.rotation.set(0, s * .12 * power, -.03 - .06 * power); by.spine.rotation.set(0, -s * .12 * power, 0); by.chest.rotation.set(0, -s * .12 * power, Math.sin(phase * .4) * .01); by.head.rotation.z = .05;
      for (const [n, k] of [['L', 1], ['R', -1]] as const) {
        const a = s * k, bend = Math.max(0, c * k); aim('thigh' + n, [a * .5 * power + bend * .28 * power, -1, .06 * k]); aim('shin' + n, [a * .42 * power - bend * .85 * power, -1, .05 * k]); by['foot' + n].rotation.z = (a * .3 + bend * .2) * power;
        aim('arm' + n, [-a * .5 * power, -1, .22 * k]); aim('fore' + n, [.28 - a * .55 * power, -1, .02 * k]);
      }
    },
  };
}
export type Person = ReturnType<typeof createPerson>;
