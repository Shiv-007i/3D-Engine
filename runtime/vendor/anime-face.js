/*! Anime head and hair from Humanoit, https://github.com/azakhary/humanoit.git at 31ebd49
MIT License

Copyright (c) 2026 Avetis Zakharyan and Humanoit contributors

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
*/
import * as T from "three";
import { BufferAttribute, BufferGeometry, DataTexture, DynamicDrawUsage, FloatType, Group, Matrix4, Mesh, NearestFilter, Object3D, RGBAFormat, Vector4 } from "three";
// tools/humanoit/src/math/mesh.js
var clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
function smooth$1(a, b, x) {
	const u = clamp((x - a) / (b - a), 0, 1);
	return u * u * (3 - 2 * u);
}
// tools/humanoit/src/studio/preview-fields.js
var percent = (id, label, initial = 50, max = 100, min = 0) => ({
	id,
	label,
	type: "number",
	min,
	max,
	step: 1,
	unit: "%",
	default: initial
});
var toggle = (id, label, value) => ({
	id,
	label,
	type: "boolean",
	default: value
});
({ ...toggle("portrait", "Portrait lighting", false) }), { ...percent("microrelief", "Microrelief", 100, 200) }, { ...percent("diffusion", "Skin diffusion", 0) }, { ...toggle("deepDiffusion", "Second diffusion layer", false) };
var angle = (id, label, initial, min, max) => ({
	id,
	label,
	type: "number",
	min,
	max,
	step: 1,
	unit: "°",
	default: initial
});
// tools/humanoit/src/studio/anime-lighting.js
var controls = [
	angle("azimuth", "Light direction", -14, -180, 180),
	angle("elevation", "Light height", 45, -30, 90),
	percent("shadow", "Shadow strength"),
	percent("bands", "Shadow bands"),
	percent("softness", "Edge softness"),
	percent("warmth", "Shadow warmth"),
	{
		...percent("faceLight", "Face shading"),
		requiresAnimeFace: true
	},
	percent("relief", "Back shading"),
	percent("highlight", "Highlights"),
	percent("ink", "Line weight"),
	percent("detailInk", "Inner lines"),
	percent("surfaceDetail", "Fabric texture", 0)
].map((f) => ({
	...f,
	name: "anime" + f.id[0].toUpperCase() + f.id.slice(1),
	scale: f.unit === "°" ? Math.PI / 180 : .01
}));
function animeUniforms() {
	return Object.fromEntries(controls.map((f) => [f.name, { value: f.default * f.scale }]));
}
function updateAnimeUniforms(uniforms, look) {
	const settings = look.animeShading ?? look.pipelineSettings?.anime;
	for (const f of controls) {
		const v = settings?.[f.id];
		const x = Number.isFinite(v) ? Math.max(f.min, Math.min(f.max, v)) : f.default;
		uniforms[f.name].value = x * f.scale;
	}
}
var animeKeyGLSL = `
uniform float animeAzimuth,animeElevation;
vec3 animeKey(){
  float h=cos(animeElevation);
  return vec3(h*sin(animeAzimuth),sin(animeElevation),h*cos(animeAzimuth));
}
`;
var animeLightingGLSL = `
${`
${`
${animeKeyGLSL}
uniform float animeShadow,animeSoftness,animeWarmth,animeInk,animeHighlight;
uniform float animeBands,animeDetailInk;
vec3 animeDirect(){return mat3(viewMatrix)*animeKey();}
vec3 animeCounter(){return mat3(viewMatrix)*(animeKey()*vec3(-1.,1.,-1.));}
// A neutral midpoint preserves blonde, auburn and dyed roots. Both
// swept combs and bundled grooms follow the same warmth adjustment.
vec3 animeHairTint(){
  return mix(vec3(.27,.305,.46),vec3(.47,.315,.255),animeWarmth);
}
vec3 animePalette(vec3 day,vec3 tint,float shade){
  // At maximum strength use two shadow layers. Linear extrapolation
  // past the default would clip individual colour channels to black.
  vec3 layer=mix(vec3(1.),tint,shade);
  vec3 color=day*mix(vec3(1.),layer,min(1.,2.*animeShadow));
  return color*mix(vec3(1.),layer,max(0.,2.*animeShadow-1.));
}
`}

// A constant Fresnel threshold produces oversized strokes on flat folds
// and a broken line on fingers. Estimate the radius normal to the edge,
// then convert a screen-space stroke into a local facing threshold.
// Position is the vector from the surface to the camera, in view metres.
float animeOutline(vec3 n,vec3 eye,vec3 position){
  float facing=dot(n,eye);
  vec3 dx=dFdx(position),dy=dFdy(position);
  vec2 across=n.xy/max(.001,length(n.xy));
  vec2 gradient=vec2(dFdx(facing),dFdy(facing));
  float curvature=-dot(across,gradient)/max(1.e-6,length(across.x*dx+across.y*dy));
  float pixel=sqrt(abs(dot(cross(dx,dy),eye)));
  float stroke=clamp(.002,1.13*pixel,1.76*pixel)*2.*animeInk;
  float angle=sqrt(2.*stroke*max(0.,curvature));
  float width=clamp(angle,.06,.64);
  float aa=clamp(.63*length(gradient),.035,.25);
  float coverage=1.-smoothstep(width-aa,width+aa,abs(facing));
  float convex=-dot(across,gradient)/max(length(gradient),.0001);
  return coverage*smoothstep(.06,.58,convex)*smoothstep(0.,.12,angle)*smoothstep(0.,.25,animeInk);
}

`}
uniform float animeRelief,animeFaceLight;
vec3 animeLight(vec3 guide,vec3 eye,vec3 base,float cloth,float occlusion,float fill,float dorsum,vec2 form){
  vec3 light=animeDirect();
  float mainLight=dot(guide,light);
  float backLight=.83*dot(guide,animeCounter());
  // A hard switch between the two lights leaves a dark stripe down a
  // cylindrical limb. Round their meeting point on skin, retaining the
  // tighter falloff that defines the folds of the matte fabric.
  float delta=backLight-mainLight;
  float wrap=.5*(mainLight+backLight+sqrt(delta*delta+.115));
  float panel=mix(mainLight,backLight,smoothstep(-.12,.12,delta));
  float key=mix(wrap,panel,cloth)+form.x;
  float blur=.004+animeSoftness*animeSoftness*.22;
  float spread=max(blur,min(.3,.63*fwidth(key)));
  spread=max(spread,mix(.008+.304*animeSoftness,.02+.23*animeSoftness,cloth));
  // Broad, curved panels need a continuous halftone between their bands.
  // This avoids a solid plate of shadow across the back on a camera turn.
  spread=mix(spread,max(spread,.13+.16*animeSoftness),dorsum);
  float boundary=.28-key;
  float shadow=smoothstep(-spread,spread,boundary);
  float deep=smoothstep(.28-spread,.28+spread,boundary);
  float contact=1.-smoothstep(.22,.94,occlusion);
  float band=.68*shadow+.32*deep;
  float shade=mix(1.-smoothstep(-.12,.83,key),band,.36+.64*animeBands);
  shade=min(1.,shade+.42*contact);
  // Reflected fill softens broad downward-facing folds on matte fabric.
  float matte=.32*(1.-smoothstep(-.52,.68,key))+.06*contact;
  shade=mix(shade,matte,fill);
  float broadTone=.79*(1.-smoothstep(-.35,.91,key));
  shade=mix(shade,broadTone,dorsum*.64);
  shade=min(1.,shade+.19*form.y);

  // Different light and shadow palettes for warm skin and opaque fabric.
  // Keep the hue of the shadow edge independent of its softness.
  vec3 lit=base*mix(vec3(1.162,1.493,1.544),vec3(1.009,1.075,1.166),cloth);
  vec3 tint=mix(vec3(.62,.62,.65),vec3(.764,.352,.306),animeWarmth);
  vec3 fabricTint=mix(vec3(.56,.536,.683),vec3(.625,.555,.635),dorsum);
  vec3 color=animePalette(lit,mix(tint,fabricTint,cloth),shade);
  float edge=1.-smoothstep(.02,.05+spread,abs(boundary));
  color*=1.-vec3(.0,.05,.06)*animeWarmth*edge*animeShadow*2.*(1.-cloth);

  // A restrained view-dependent highlight on the side facing the key.
  vec3 halfAngle=eye+light;
  float h=dot(guide,halfAngle)/max(.0001,length(halfAngle));
  float aa=max(.004+.035*animeSoftness,min(.08,.63*fwidth(h)));
  float highlight=smoothstep(.966-aa,.966+aa,h)*(1.-shadow)*(1.-contact)*
    smoothstep(.04,.52,mainLight)*(1.-smoothstep(0.,.22,form.y));
  color=mix(color,vec3(1.,.975,.94),highlight*animeHighlight*mix(.32,.17,cloth)*(1.-.48*dorsum));
  return max(color,vec3(0.));
}

// Narrow the broad curvature signal along the spine and the inner
// margins of the shoulder blades. The guide follows material coordinates
// as the pose changes. Flat areas without a measured hollow stay unmarked.
vec2 animeBackRelief(vec3 form,float cavity,float dorsum){
  float x=abs(form.x);
  float lower=smoothstep(1.,1.083,form.y)*(1.-smoothstep(1.19,1.27,form.y));
  float line=x/.010;
  float middle=.32+exp(-line*line);
  middle*=.48+.56*(1.-smoothstep(1.042,1.215,form.y))+.23*(1.-smoothstep(1.08,1.124,form.y));
  float midline=mix(cavity,cavity*middle,lower*(1.-smoothstep(.035,.072,x)));
  // A slender medial border turns out and softens at the lower
  // tip. End the arc before the ribs turn into the waist.
  float t=(1.29-form.y)/.05;
  float border=.044+.019*t+.011*t*t;
  float width=mix(.005,.018,1.-smoothstep(1.22,1.317,form.y));
  float edge=(x-border)/width;
  float taper=smoothstep(1.202,1.236,form.y)*(1.-smoothstep(1.261,1.354,form.y));
  float blade=exp(-edge*edge)*taper*smoothstep(.001,.019,cavity);
  // Separate light placement from persistent contact shadow. The
  // signed bias rounds the flank, while the inner margin turns with it.
  float hollow=min(.69,midline+.52*blade)*animeRelief*2.;
  float flank=smoothstep(.056,.155,x);
  // The shoulder turns up toward the light above the rib cage.
  // Keep the shadow under the blade separate from the side plane.
  float bias=.042+mix(-.197,.16,smoothstep(1.194,1.253,form.y))*flank;
  return vec2(bias*dorsum-.53*hollow,hollow);
}

uniform bool animeHead;
uniform mat4 animeViewToHead;
uniform float animeJawOpen;
// At the neck seam both meshes use the same normal and the same soft
// palette. Hard bands on the tendons would form a fork below the chin.
vec3 animeThroat(vec3 base,float light,float contact){
  vec3 shade=mix(vec3(.95,1.045,1.06),vec3(1.01,.725,.664),animeWarmth);
  float dark=.38*(1.-smoothstep(-.67,.64,light));
  return base*mix(vec3(1.175,1.546,1.586),shade,min(1.4,2.*animeShadow*(dark+contact)));
}

// The jaw casts onto both the neck bridge and the upper body. Evaluate
// the same soft, oval occluder in head heights on each side of the seam.
// The distance from the ray toward the key determines the penumbra.
vec3 animeChinShade(vec3 color,vec3 base,vec3 p,vec3 key,float opening){
  vec3 delta=vec3(0.,.068-.06*opening,.228)-p;
  float t=max(0.,dot(delta,key));
  float radius=length((delta-key*t)*vec3(.76,1.,1.));
  float band=.168*(.72+.56*animeSoftness);
  float hit=1.-smoothstep(.19-band,.19+band,radius);
  // Taper toward the clavicles. A bent head must never project a
  // second shadow onto the nape or across the shoulders.
  float arch=p.y-1.5*p.x*p.x;
  float throat=smoothstep(-.14,.03,p.z-.55*max(0.,-.038-p.y))*smoothstep(-.295,-.129,arch);
  float power=smoothstep(.03,.68,key.y)*smoothstep(0.,.13,t);
  vec3 tone=mix(vec3(.81,.89,.92),vec3(.86,.573,.488),animeWarmth);
  float alpha=min(1.,1.96*animeShadow*throat*hit*power);
  return mix(color,min(base*tone*.94,color),alpha);
}

vec3 animeShade(vec3 n,vec3 eye,vec3 base,float cloth,float occlusion,vec3 position,vec3 guide,float fill,float dorsum,vec2 form,float collar){
  vec3 color=animeLight(guide,eye,base,cloth,occlusion,fill,dorsum,form);
  color=mix(color,animeThroat(base,dot(n,mat3(viewMatrix)*animeKey()),.115),collar);
  if(animeHead&&collar>0.){
    vec3 p=(animeViewToHead*vec4(-position,1.)).xyz;
    vec3 key=normalize(mat3(animeViewToHead)*mat3(viewMatrix)*animeKey());
    color=mix(color,animeChinShade(color,base,p,key,animeJawOpen),collar);
  }
  vec3 ink=mix(vec3(.13,.047,.039),vec3(.082,.055,.093),cloth);
  // A narrow fold can graze the camera for less than one pixel. Fade
  // interior strokes where the broader surface still faces the viewer.
  float broad=abs(dot(guide,eye));
  float interior=smoothstep(0.,.086,dot(guide-n,eye))*smoothstep(.03,.13,broad);
  return mix(color,ink,animeOutline(n,eye,position)*(1.-interior));
}
`;
// tools/humanoit/src/portrait/anime-surface.js
var latitude = (y) => Math.acos(clamp(1 - 2 * y, -1, 1));
var profiles = [
	[
		0,
		0,
		.294,
		.294
	],
	[
		.012,
		.048,
		.338,
		.184
	],
	[
		.048,
		.123,
		.352,
		.035
	],
	[
		.105,
		.209,
		.376,
		-.148
	],
	[
		.136,
		.238,
		.385,
		-.202
	],
	[
		.16,
		.259,
		.395,
		-.227
	],
	[
		.195,
		.282,
		.4,
		-.243
	],
	[
		.225,
		.301,
		.398,
		-.26
	],
	[
		.3,
		.33,
		.375,
		-.338
	],
	[
		.41,
		.358,
		.362,
		-.402
	],
	[
		.5,
		.373,
		.418,
		-.43
	],
	[
		.59,
		.38,
		.431,
		-.438
	],
	[
		.7,
		.374,
		.416,
		-.424
	],
	[
		.8,
		.343,
		.37,
		-.383
	],
	[
		.9,
		.271,
		.285,
		-.302
	],
	[
		.97,
		.174,
		.173,
		-.198
	],
	[
		1,
		0,
		0,
		0
	]
].map(([y, w, f, b]) => [
	latitude(y),
	w,
	(f + b) / 2,
	(f - b) / 2
]);
function section(y) {
	const t = latitude(y);
	let i = 0;
	while (i < profiles.length - 2 && t > profiles[i + 1][0]) i++;
	const a = profiles[i - 1], b = profiles[i], c = profiles[i + 1], d = profiles[i + 2];
	const span = c[0] - b[0], u = (t - b[0]) / span, v = 1 - u;
	function interpolate(k) {
		const m = a ? span * (c[k] - a[k]) / (c[0] - a[0]) : k === 2 ? 0 : c[k] - b[k];
		const n = d ? span * (d[k] - b[k]) / (d[0] - b[0]) : k === 2 ? 0 : c[k] - b[k];
		return b[k] * v * v * (1 + 2 * u) + c[k] * u * u * (1 + 2 * v) + u * v * (v * m - u * n);
	}
	return {
		width: interpolate(1),
		center: interpolate(2),
		radius: interpolate(3)
	};
}
var bell$1 = (x) => Math.exp(-x * x);
var jawWeight = (y) => 1 - smooth$1(.09, .24, y);
var hingeWeight = (z) => smooth$1(.102, .294, z);
function front(x, y, c, ring, smile, pucker) {
	const base = ring.center + c * ring.radius;
	if (y > .84 || y < .015 || c <= 0) return base;
	const u = Math.abs(x);
	const orbit = -.017 * bell$1((u - .21) / .156) * bell$1((y - .46) / .114);
	const temple = -.048 * bell$1((u - .296) / .105) * bell$1((y - .542) / .116);
	const canthus = -.022 * bell$1((u - .107) / .105) * bell$1((y - .445) / .126);
	const brow = -.053 * bell$1((u - .189) / .184) * bell$1((y - .579) / .089) * smooth$1(.375, .522, y);
	const glabella = .035 * bell$1((u - .078) / .085) * bell$1((y - .601) / .085);
	const lid = -.029 * bell$1((u - .154) / .13) * (bell$1((y - .343) / .057) + .71 * bell$1((y - .49) / .059));
	const sphere = .016 * bell$1((u - .21) / .077) * bell$1((y - .415) / .084);
	const socket = (canthus + brow + glabella + lid + sphere) * smooth$1(.014, .082, u) * smooth$1(.16, .3, y);
	const bridge = .052 * bell$1((y - .368) / .109) * bell$1(x / .074);
	const tip = .061 * bell$1((y - .281) / .044) * bell$1(x / .064);
	const philtrum = .016 * bell$1((y - .208) / .041) * bell$1(x / .095);
	const lipY = y - .157 - .008 * smile * smooth$1(0, .059, u);
	const lip = (.019 + .018 * pucker) * bell$1(lipY / .024) * bell$1(x / .12);
	const corner = -.017 * bell$1((u - .154) / .093) * bell$1((y - .161) / .106) * smooth$1(.035, .168, u);
	const cheek = (.012 + .009 * smile) * bell$1((u - .177) / .109) * bell$1((y - .275) / .08);
	return base + (orbit + temple + socket + bridge + tip + philtrum + lip + corner + cheek) * smooth$1(0, .55, c) * smooth$1(.015, .074, y) * smooth$1(.84, .615, y);
}
function loft(segments, steps) {
	const geometry = new BufferGeometry(), indices = [];
	const count = segments * (steps - 1) + 2;
	geometry.setAttribute("position", new BufferAttribute(new Float32Array(3 * count), 3));
	for (let i = 0; i < segments; i++) {
		const j = (i + 1) % segments;
		indices.push(0, 1 + j, 1 + i);
		let r = 1;
		for (; r + segments < count - 1; r += segments) indices.push(r + i, r + j, r + i + segments, r + j, r + j + segments, r + i + segments);
		indices.push(r + i, r + j, count - 1);
	}
	geometry.setIndex(indices);
	return geometry;
}
function earGeometry() {
	const columns = 56, rows = 44, geometry = loft(columns, rows);
	const p = geometry.attributes.position;
	const ear = new BufferAttribute(new Float32Array(3 * p.count), 3);
	geometry.setAttribute("ear", ear);
	for (let j = 0, index = 0; j <= rows; j++) {
		const v = -Math.cos(Math.PI * j / rows), r = Math.sin(Math.PI * j / rows);
		for (let i = 0; i < (j === 0 || j === rows ? 1 : columns); i++) {
			const t = -i * Math.PI * 2 / columns, u = r * Math.sin(t), side = r * Math.cos(t);
			const d = Math.sqrt(u * u + v * v);
			const rim = .016 * bell$1((d - .79) / .108) * smooth$1(-.45, .145, v);
			const fold = .012 * bell$1((d - .49) / .132) * smooth$1(-.55, .43, v - u) * smooth$1(-.5, .05, v);
			const bowl = .026 * bell$1((u - .12) / .49) * bell$1((v + .03) / .59);
			const out = .0345 * side + (rim + fold - bowl) * smooth$1(0, .45, side);
			const along = u * .084 * (1 + .251 * v);
			ear.setXYZ(index, u, v, side);
			const crest = smooth$1(.35, 1, v);
			const flare = .013 * bell$1((v + .47) / .38) * smooth$1(.03, .81, -u);
			const lobe = (.0068 + .001 * v - .028 * smooth$1(.26, .88, -v)) * r * r - .004 * smooth$1(.64, 1, -v);
			const round = .003 * side * smooth$1(.16, .89, -v);
			const forward = .004 * bell$1((v + .66) / .28) * smooth$1(.15, .7, side);
			const root = .034 * smooth$1(.32, .69, u) + .009 * smooth$1(.12, .65, v) * smooth$1(0, .48, u);
			const seat = .015 * smooth$1(.1, .63, -v) * smooth$1(.16, .8, -side);
			p.setXYZ(index++, .3445 + .87 * out - .49 * along + .023 * v + lobe - .005 * crest - .009 * smooth$1(.7, 1, v) - root + flare - seat + round, .3365 + .121 * v + .016 * crest + .0085 * r * r, -.075 + .49 * out + .87 * along - .036 * v + .011 * crest + .017 * smooth$1(.45, 1, -v) + forward);
		}
	}
	geometry.computeVertexNormals();
	return geometry;
}
function createAnimeSurface(material) {
	const group = new Group(), segments = 144, rows = 144;
	group.name = "Anime head";
	const geometry = loft(segments, rows), head = new Mesh(geometry, material);
	const fullIndex = geometry.index;
	geometry.attributes.position.setUsage(DynamicDrawUsage);
	head.name = "Anime face";
	group.add(head);
	const ears = earGeometry();
	for (const sign of [-1, 1]) {
		const ear = new Mesh(ears, material);
		ear.name = sign > 0 ? "Left ear" : "Right ear";
		ear.scale.x = sign;
		group.add(ear);
	}
	const rings = Array.from({ length: 145 }, (_, j) => {
		const y = .5 - .5 * Math.cos(Math.PI * j / rows);
		return {
			y,
			...section(y)
		};
	});
	let jaw, smile, pucker;
	function neutralDepth(x, y) {
		const ring = section(y), s = ring.width ? x / ring.width : 0;
		return front(x, y, Math.sqrt(Math.max(0, 1 - s * s)), ring, smile, pucker);
	}
	function depth(x, y) {
		let h = y;
		if (jaw && y < .24) {
			let lo = Math.max(0, y), hi = Math.min(.24, y + .09 * jaw);
			for (let i = 0; i < 16; i++) {
				h = (lo + hi) * .5;
				const hinge = Math.abs(x) < .1 && y > .045 ? 1 : hingeWeight(neutralDepth(x, h));
				if (h - .09 * jaw * jawWeight(h) * hinge < y) lo = h;
				else hi = h;
			}
		}
		return neutralDepth(x, h);
	}
	function update(channels = {}) {
		const j = clamp(channels.jawOpen ?? 0, 0, 1), s = clamp(channels.smile ?? 0, 0, 1), p = clamp(channels.pucker ?? 0, 0, 1);
		if (j === jaw && s === smile && p === pucker) return;
		const first = jaw == null, onlyJaw = s === smile && p === pucker;
		jaw = j;
		smile = s;
		pucker = p;
		const positions = geometry.attributes.position;
		let index = 0;
		for (let r = 0; r <= rows; r++) {
			const ring = rings[r], { y, width } = ring;
			if (!first && y > (onlyJaw ? .24 : .58)) break;
			const opening = .09 * jaw * jawWeight(y);
			for (let i = 0; i < (r === 0 || r === rows ? 1 : segments); i++) {
				const angle = i * 2 * Math.PI / segments, x = width * Math.sin(angle);
				const z = onlyJaw ? positions.getZ(index) : front(x, y, Math.cos(angle), ring, smile, pucker);
				const height = y - opening * hingeWeight(z);
				positions.setXYZ(index++, x, height, z);
			}
		}
		positions.needsUpdate = true;
		const displayed = geometry.index;
		geometry.index = fullIndex;
		geometry.computeVertexNormals();
		geometry.index = displayed;
		geometry.computeBoundingSphere();
	}
	update();
	return {
		group,
		head,
		depth,
		update,
		dispose() {
			group.removeFromParent();
			geometry.dispose();
			ears.dispose();
		}
	};
}
// tools/humanoit/src/portrait/anime-outline.js
var samples = 1024, last = 1023;
function adjacency(index, n) {
	const links = /* @__PURE__ */ new Map(), edges = new Uint32Array(index.length * 2);
	let size = 0;
	for (let t = 0; t < index.length; t += 3) for (let i = 0; i < 3; i++) {
		const a = index[t + i], b = index[t + (i + 1) % 3];
		const id = Math.min(a, b) * n + Math.max(a, b);
		const k = links.get(id);
		if (k === void 0) {
			links.set(id, size);
			edges[size++] = a;
			edges[size++] = b;
			edges[size++] = t / 3;
			edges[size++] = index.length / 3;
		} else edges[k + 3] = t / 3;
	}
	return edges;
}
function sweep(data, a, b, c, d, offset) {
	if (a === c) return;
	const step = (d - b) / (c - a);
	const first = Math.ceil(Math.min(a, c)), end = Math.floor(Math.max(a, c));
	let value = b + (first - a) * step;
	for (let i = first; i <= end; i++, value += step) {
		const k = 4 * i + offset;
		if (value < data[k]) data[k] = value;
		if (value > data[k + 1]) data[k + 1] = value;
	}
}
function headEnvelope(geometry) {
	const position = geometry.attributes.position, index = geometry.index.array, n = position.count;
	const edges = adjacency(index, n), front = new Uint8Array(index.length / 3 + 1);
	const x = new Float32Array(n), y = new Float32Array(n);
	const data = new Float32Array(samples * 4);
	const texture = new DataTexture(data, samples, 1, RGBAFormat, FloatType);
	texture.magFilter = texture.minFilter = NearestFilter;
	texture.generateMipmaps = false;
	const rect = new Vector4(), matrix = new Matrix4(), previous = new Matrix4();
	const uniforms = {
		headSpans: { value: texture },
		headRect: { value: rect },
		headOutlineValid: { value: false }
	};
	let version;
	function project(e) {
		let left = 1e400, bottom = 1e400, right = -1e400, top = -1e400;
		const p = position.array;
		for (let i = 0, k = 0; i < n; i++, k += 3) {
			const u = p[k], v = p[k + 1], w = p[k + 2];
			const depth = e[3] * u + e[7] * v + e[11] * w + e[15];
			if (!(depth > 1e-6)) return false;
			x[i] = (e[0] * u + e[4] * v + e[8] * w + e[12]) / depth;
			y[i] = (e[1] * u + e[5] * v + e[9] * w + e[13]) / depth;
			left = Math.min(left, x[i]);
			right = Math.max(right, x[i]);
			bottom = Math.min(bottom, y[i]);
			top = Math.max(top, y[i]);
		}
		if (!(right > left && top > bottom)) return false;
		rect.set(left, bottom, last / (right - left), last / (top - bottom));
		for (let i = 0; i < n; i++) {
			x[i] = (x[i] - left) * rect.z;
			y[i] = (y[i] - bottom) * rect.w;
		}
		for (let i = 0; i < data.length; i += 4) {
			data[i] = data[i + 2] = last;
			data[i + 1] = data[i + 3] = 0;
		}
		for (let i = 0, t = 0; i < index.length; i += 3, t++) {
			const a = index[i], b = index[i + 1], c = index[i + 2];
			front[t] = +((x[b] - x[a]) * (y[c] - y[a]) > (y[b] - y[a]) * (x[c] - x[a]));
		}
		for (let i = 0; i < edges.length; i += 4) {
			if (front[edges[i + 2]] === front[edges[i + 3]]) continue;
			const a = edges[i], b = edges[i + 1];
			sweep(data, y[a], x[a], y[b], x[b], 0);
			sweep(data, x[a], y[a], x[b], y[b], 2);
		}
		texture.needsUpdate = true;
		return true;
	}
	function update(shell, camera) {
		matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(shell.matrixWorld);
		if (version === position.version && matrix.equals(previous)) return;
		version = position.version;
		previous.copy(matrix);
		uniforms.headOutlineValid.value = project(matrix.elements);
	}
	return {
		uniforms,
		update,
		dispose: () => texture.dispose()
	};
}
var headEnvelopeGLSL = `
uniform sampler2D headSpans;
uniform vec4 headRect;
uniform bool headOutlineValid;
varying vec4 headClip;
vec4 headSpan(float t){
  float q=clamp(t,0.,${last}.);
  int i=min(1022,int(q));
  return mix(texelFetch(headSpans,ivec2(i,0),0),texelFetch(headSpans,ivec2(i+1,0),0),q-float(i));
}
float headOutline(float stroke,float weight){
  if(!headOutlineValid)return 0.;
  vec2 p=(headClip.xy/headClip.w-headRect.xy)*headRect.zw;
  vec2 lr=headSpan(p.y).rg,bt=headSpan(p.x).ba;
  vec2 px=max(fwidth(p),vec2(1.e-6));
  vec2 span=min(p-vec2(lr.x,bt.x),vec2(lr.y,bt.y)-p);
  // At diagonal edges an axis-aligned span overestimates distance by up
  // to sqrt(2). Derivatives convert the projected span to normal distance.
  vec2 dx=dFdx(span),dy=dFdy(span);
  vec2 tilt=sqrt(dx*dx+dy*dy);
  vec2 along=span/clamp(tilt,px,1.414214*px);
  float dist=min(along.x,along.y);
  float width=clamp(weight*${last}./px.y,.84,3.25)*stroke;
  return 1.-smoothstep(width-.6,width+.6,dist);
}
`;
// tools/humanoit/src/portrait/lash-color.js
var saturate = (x) => Math.max(0, Math.min(1, x));
var b = .3;
var D = 5.969 - .215 * b + 2.532 * b ** 2 - 10.73 * b ** 3 + 5.574 * b ** 4 + .245 * b ** 5;
var coeff = [
	.506,
	.841,
	1.653
], red = [
	.343,
	.733,
	1.924
];
function lashColor({ Melanin, Redness, DyeColor }) {
	const amount = -Math.log(Math.max(1 - saturate(Melanin), 1e-4)), r = saturate(Redness);
	const raw = coeff.map((base, i) => {
		const absorb = amount * ((1 - r) * base + r * red[i]) + (Math.log(saturate(DyeColor[i])) / D) ** 2;
		return Math.exp(-Math.sqrt(absorb) * D);
	});
	const y = .299 * raw[0] + .587 * raw[1] + .114 * raw[2];
	const cb = (.5 + .564 * (raw[2] - y)) * .935 - .5, cr = (.5 + .713 * (raw[0] - y)) * 1.0650001 - .5;
	const boost = [
		y + 1.402 * cr,
		y - .34414 * cb - .71414 * cr,
		y + 1.772 * cb
	];
	return raw.map((x, i) => x + (saturate(boost[i]) - x) * r ** 2.2);
}
// tools/humanoit/src/portrait/surface.js
var { PI, sin, cos, sqrt, abs, pow, max, min, exp } = Math;
var TAU = 2 * PI;
var sat = (x) => min(1, max(0, x));
var lerp = (a, b, t) => a + (b - a) * t;
var smooth = (a, b, x) => {
	const t = sat((x - a) / (b - a));
	return t * t * (3 - 2 * t);
};
var bell = (x) => exp(-x * x);
function random(seed) {
	return () => {
		seed = Math.imul(seed, 1664525) + 0x3c6ef35f >>> 0;
		return seed / 4294967296;
	};
}
function follower(anchor, group) {
	const x = new T.Vector3(), y = x.clone(), z = x.clone(), c = x.clone(), b = x.clone();
	const neutral = new T.Matrix4(), now = new T.Matrix4();
	function fit(v, target) {
		c.fromArray(v, 29874);
		b.fromArray(v, 47862);
		x.subVectors(c, b);
		c.lerp(b, .5);
		y.fromArray(v, 8847).sub(b.fromArray(v, 8910));
		const scale = x.length();
		x.normalize();
		z.crossVectors(x, y).normalize();
		y.crossVectors(z, x);
		return target.makeBasis(x, y, z).scale(b.setScalar(scale)).setPosition(c);
	}
	let reference;
	return (v, shape = anchor) => {
		if (reference !== shape) {
			fit(shape, neutral).invert();
			reference = shape;
		}
		fit(v, now).multiply(neutral).decompose(group.position, group.quaternion, group.scale);
		group.updateMatrix();
	};
}
var Surface = class {
	p = [];
	uv = [];
	tri = [];
	rgb = [];
	vertex(x, y, z, u, v, r = 1, g = r, b = r) {
		this.p.push(x * .001, 1.6 + y * .001, z * .001);
		this.uv.push(u, v);
		this.rgb.push(r, g, b);
	}
	connect(first, stride, reverse = false) {
		for (let j = 0; j < stride - 1; j++) {
			const a = first + j, b = a + stride;
			if (reverse) this.tri.push(a, b, a + 1, a + 1, b, b + 1);
			else this.tri.push(a, a + 1, b, a + 1, b + 1, b);
		}
	}
	get size() {
		return this.p.length / 3;
	}
	geometry() {
		const g = new T.BufferGeometry();
		g.setAttribute("position", new T.Float32BufferAttribute(this.p, 3));
		g.setAttribute("uv", new T.Float32BufferAttribute(this.uv, 2));
		g.setAttribute("color", new T.Float32BufferAttribute(this.rgb, 3));
		g.setIndex(this.tri);
		g.computeVertexNormals();
		return g;
	}
	mesh(name, mat) {
		const obj = new T.Mesh(this.geometry(), mat);
		obj.name = name;
		obj.castShadow = false;
		obj.receiveShadow = true;
		return obj;
	}
};
function map(w, h, sample, repeat = false) {
	const rgba = new Uint8Array(4 * w * h);
	for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
		const [r, g, b, a = 1] = sample((x + .5) / w, (y + .5) / h);
		rgba[i] = sat(r) * 255 + .5;
		rgba[i + 1] = sat(g) * 255 + .5;
		rgba[i + 2] = sat(b) * 255 + .5;
		rgba[i + 3] = sat(a) * 255 + .5;
	}
	const tex = new T.DataTexture(rgba, w, h, T.RGBAFormat);
	tex.magFilter = T.LinearFilter;
	tex.minFilter = T.LinearMipmapLinearFilter;
	tex.generateMipmaps = true;
	tex.colorSpace = T.SRGBColorSpace;
	if (repeat) tex.wrapS = tex.wrapT = T.RepeatWrapping;
	tex.anisotropy = 4;
	tex.needsUpdate = true;
	return tex;
}
// tools/humanoit/src/portrait/anime-eyes.js
var center = .1855, level = .409, radius = .0905;
var steps = 48, bands = 12;
function eyeMaterial(side) {
	return new T.ShaderMaterial({
		name: "Violet iris and sclera",
		uniforms: {
			gaze: { value: new T.Vector2() },
			side: { value: side }
		},
		side: T.DoubleSide,
		toneMapped: false,
		vertexShader: `
      attribute float opening;
      varying vec2 localEye;
      varying float lid;
      varying float profile;
      void main(){
        lid=opening;
        vec3 axis=vec3(modelViewMatrix[0][2],modelViewMatrix[1][2],modelViewMatrix[2][2]);
        profile=smoothstep(.4,.98,abs(normalize(axis).x));
        localEye=uv;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
      }`,
		fragmentShader: `
      uniform vec2 gaze;
      uniform float side;
      varying vec2 localEye;
      varying float lid;
      varying float profile;
      float oval(vec2 uv,vec2 size){
        float r=length(uv/size);
        float aa=max(.015,.55*fwidth(r));
        return 1.-smoothstep(1.-aa,1.+aa,r);
      }
      void main(){
        vec2 p=(localEye-vec2(-.096,.011)-gaze)/vec2(.6,.798);
        float r=length(p);
        float light=smoothstep(-.21,1.04,-p.y);
        vec3 iris=mix(vec3(.073,.034,.085),vec3(.82,.475,.80),light);
        iris+=vec3(.016,.008,.09)*smoothstep(.15,.65,abs(p.x));
        float pupil=oval(p+vec2(.089,.143),vec2(.28,.292));
        iris=mix(iris,vec3(.024,.008,.04),pupil*.795);
        // Soft lower crescent, dark limbal ring and a cool upper lid shadow.
        iris+=vec3(.108,.083,.071)*exp(-85.*pow(abs(r-.69),2.))*smoothstep(.36,.78,-p.y);
        vec3 ring=mix(vec3(.040,.015,.029),vec3(.19,.079,.09),light);
        iris=mix(ring,iris,oval(p,vec2(.852,.872)));
        vec3 white=mix(vec3(.99,.91,.92),vec3(.59,.48,.54),smoothstep(.40,1.,lid));
        vec3 color=mix(white,iris,oval(p,vec2(1.)));
        color*=1.-.42*smoothstep(.79,1.,lid);
        // The reflection moves and dims toward grazing angles.
        // Both eyes catch the key on the same side of the face.
        vec2 glint=vec2(p.x*side,p.y);
        float key=oval(glint-vec2(-.581+profile*.235,.254),vec2(.208,.154));
        float fill=oval(glint-vec2(.462,-.476),vec2(.075,.055));
        color=mix(color,vec3(1.,.966,1.),max(key,.56*fill)*(1.-profile*.57));
        gl_FragColor=vec4(color,1.);
        #include <colorspace_fragment>
      }`
	});
}
function grid(count, bands, material, name) {
	const geometry = new T.BufferGeometry(), indices = [];
	const stride = bands + 1;
	const position = new T.BufferAttribute(new Float32Array((count + 1) * stride * 3), 3);
	position.setUsage(T.DynamicDrawUsage);
	geometry.setAttribute("position", position);
	for (let i = 0; i < count; i++) for (let j = 0; j < bands; j++) {
		const k = i * stride + j;
		indices.push(k, k + stride, k + 1, k + 1, k + stride, k + stride + 1);
	}
	geometry.setIndex(indices);
	const mesh = new T.Mesh(geometry, material);
	mesh.name = name;
	return mesh;
}
function eye(group, side, depth, inks) {
	const label = side === 1 ? "Left" : "Right";
	const material = eyeMaterial(side);
	const iris = grid(steps, bands, material, label + " eye");
	group.add(iris);
	const vertices = iris.geometry.attributes.position;
	const uv = new T.BufferAttribute(new Float32Array(vertices.count * 2), 2);
	const opening = new T.BufferAttribute(new Float32Array(vertices.count), 1);
	iris.geometry.setAttribute("uv", uv);
	iris.geometry.setAttribute("opening", opening);
	for (let i = 0; i < vertices.count; i++) opening.setX(i, i % 13 / bands);
	function put(attr, k, u, v, offset) {
		const x = side * (center + radius * u), y = level + radius * v;
		attr.setXYZ(k, x, y, depth(x, y) + offset);
	}
	function commit(mesh) {
		mesh.geometry.attributes.position.needsUpdate = true;
		mesh.geometry.computeBoundingSphere();
	}
	function line(name, ink, offset, relief = 0) {
		const stride = relief ? 3 : 2;
		const mesh = grid(steps, stride - 1, ink, label + " " + name);
		group.add(mesh);
		const attr = mesh.geometry.attributes.position;
		return (curve) => {
			let prev = curve(0), p = prev;
			for (let i = 0; i <= steps; i++) {
				const next = curve(Math.min(1, (i + 1) / steps));
				const dx = next[0] - prev[0], dy = next[1] - prev[1];
				const scale = .5 * p[2] / Math.max(1e-6, Math.hypot(dx, dy));
				const k = stride * i;
				put(attr, k, p[0] + dy * scale, p[1] - dx * scale, offset);
				if (relief) put(attr, k + 1, p[0], p[1], offset + relief * p[2]);
				put(attr, k + stride - 1, p[0] - dy * scale, p[1] + dx * scale, offset);
				prev = p;
				p = next;
			}
			commit(mesh);
		};
	}
	const lid = line("upper lid", inks.lash, .0058);
	const wing = line("lash wing", inks.lash, .0056);
	const flick = line("outer lash", inks.lash, .0056);
	const fold = line("lid crease", inks.crease, .003);
	const brow = line("brow", inks.brow, .003, .037);
	let lastBlink, lastRaise, lastSmile, lastStyle;
	return (channels, style) => {
		const density = (style.browDensity ?? 68) / 68, length = (style.browLength ?? 0) * .01;
		const lashes = style.creatorLashes, upper = style.lashStyle === "none" ? 0 : .5 + (lashes?.UpperLength ?? .5);
		const thickness = upper > 0 ? .5 + (lashes?.FibreWidth ?? .5) : 0;
		const key = [
			density,
			length,
			upper,
			thickness
		].join("/");
		const blink = sat(channels["blink" + label] ?? 0);
		const raise = sat(channels["brow" + label] ?? 0), smile = sat(channels.smile ?? 0);
		material.uniforms.gaze.value.set(side * T.MathUtils.clamp(channels.lookX ?? 0, -1, 1) * .38, T.MathUtils.clamp(channels.lookY ?? 0, -1, 1) * .31);
		if (lastBlink === blink && lastRaise === raise && lastSmile === smile && lastStyle === key) return;
		lastStyle = key;
		lastBlink = blink;
		lastRaise = raise;
		lastSmile = smile;
		const arch = (t) => Math.pow(Math.sin(Math.PI * t), .645);
		const corner = (t) => (.16 - .01 * t) * (1 - arch(t));
		const closed = (t) => arch(t) * (-.285 + smile * .52);
		const top = (t) => corner(t) + lerp(arch(t) * (.611 + .201 * (t - .5)), closed(t), blink);
		const bottom = (t) => corner(t) + lerp(arch(t) * (-.751 + smile * .247), closed(t), blink);
		iris.visible = blink < .999;
		if (iris.visible) {
			for (let i = 0; i <= steps; i++) {
				const t = i / steps, u = 2 * t - 1, low = bottom(t), high = top(t);
				for (let j = 0; j <= bands; j++) {
					const f = j / bands, k = i * 13 + j, v = lerp(low, high, f);
					put(vertices, k, u, v, .0015 + 6e-4 * (1 - u * u) * 4 * f * (1 - f));
					uv.setXY(k, u, v);
				}
			}
			uv.needsUpdate = true;
			commit(iris);
		}
		lid((f) => {
			if (f > .75) {
				const u = (f - .75) * 4, t = u * u;
				return [
					1 - .254 * t,
					bottom(1 - .127 * t),
					.274 * (1 - .25 * blink) * (1 - u)
				];
			}
			const t = 1 - (1 - f / .75) ** 2;
			const width = (.168 + .178 * t) * Math.min(1, t * 5) * (1 - .25 * blink);
			return [
				2 * t - 1,
				top(t) + width * .28 * (1 - t * t * t),
				width
			];
		});
		const wingBase = top(.912);
		wing((t) => [
			.824 + .483 * t * upper,
			wingBase + .014 - .264 * t + .126 * t * t,
			.216 * thickness * (1 - t) * (1 - .35 * blink)
		]);
		const flickBase = top(.801);
		flick((t) => [
			.602 + .461 * t * upper,
			flickBase + .012 + .158 * t * t,
			.21 * thickness * (1 - t)
		]);
		fold((t) => [
			1.21 * t - .918,
			.768 + .316 * t - .241 * t * t + .142 * Math.sin(Math.PI * t) - .29 * blink,
			.059 * arch(t)
		]);
		brow((t) => [
			-1.072 + t * (2.26 + .23 * length),
			1.444 + .242 * Math.pow(Math.sin(Math.PI * t), .825) + raise * (.27 - .08 * t),
			.161 * density * arch(t) * (1.42 - 1.108 * t)
		]);
	};
}
function createAnimeEyes(depth) {
	const group = new T.Group();
	group.name = "Anime eyes";
	const ink = (color) => new T.MeshBasicMaterial({
		color,
		side: T.DoubleSide,
		toneMapped: false
	});
	const inks = {
		lash: ink(4400426),
		crease: ink(0xbd9282),
		brow: ink(6767929)
	};
	const eyes = [eye(group, 1, depth, inks), eye(group, -1, depth, inks)];
	function update(channels = {}, style = {}) {
		inks.brow.color.set(style.browColor ?? 6767929);
		if (style.creatorLashes) inks.lash.color.fromArray(lashColor(style.creatorLashes));
		else inks.lash.color.set(4400426);
		for (const apply of eyes) apply(channels, style);
	}
	function dispose() {
		const materials = /* @__PURE__ */ new Set();
		for (const child of group.children) {
			child.geometry.dispose();
			materials.add(child.material);
		}
		for (const material of materials) material.dispose();
		group.removeFromParent();
		group.clear();
	}
	update();
	return {
		group,
		update,
		dispose,
		level
	};
}
// tools/humanoit/src/portrait/anime-mouth.js
function lipEdges(mesh, rows, viewport, depth) {
	const { geometry } = mesh, { position } = geometry.attributes;
	const edge = new T.BufferAttribute(new Float32Array(position.count * 4), 4).setUsage(T.DynamicDrawUsage);
	geometry.setAttribute("lipEdge", edge);
	const chin = [new T.Vector4(), new T.Vector4()];
	mesh.material.uniforms.chin = { value: chin };
	mesh.onBeforeRender = (renderer) => renderer.getCurrentViewport(viewport.value);
	function pair(i, step) {
		const a = i < rows ? i : i - rows, b = i + rows >= position.count ? i : i + rows;
		const dx = position.getX(b) - position.getX(a);
		const dy = (position.getY(b) - position.getY(a)) / dx;
		const dz = (position.getZ(b) - position.getZ(a)) / dx;
		for (let k = 0; k <= 2; k++) {
			const j = i + step * k;
			edge.setXYZW(j, position.getY(j) - position.getY(i), position.getZ(j) - position.getZ(i), dy, dz);
		}
	}
	return () => {
		for (let i = 0; i < 4; i++) {
			chin[0].setComponent(i, depth(.035 * i, .04));
			chin[1].setComponent(i, depth(.065 * i, .1));
		}
		for (let i = 0; i < position.count; i += rows) {
			pair(i + 2, -1);
			pair(i + 12, 1);
		}
		edge.needsUpdate = true;
	};
}
function ribbon(group, name, segments, rows, depth, clearance, neutral, halfWidth = { value: 1 }) {
	const geometry = new T.BufferGeometry();
	const count = (segments + 1) * rows;
	const position = new T.BufferAttribute(new Float32Array(count * 3), 3).setUsage(T.DynamicDrawUsage);
	const color = new T.BufferAttribute(new Float32Array(count * 4), 4).setUsage(T.DynamicDrawUsage);
	geometry.setAttribute("position", position);
	geometry.setAttribute("color", color);
	const index = [];
	for (let i = 0; i < segments; i++) for (let j = 0; j < rows - 1; j++) {
		const k = i * rows + j;
		index.push(k, k + 1, k + rows, k + 1, k + rows + 1, k + rows);
	}
	geometry.setIndex(index);
	const viewport = { value: new T.Vector4() };
	const material = new T.ShaderMaterial({
		vertexColors: true,
		transparent: true,
		depthWrite: false,
		toneMapped: false,
		uniforms: {
			neutral: neutral ?? { value: 0 },
			halfWidth,
			viewport
		},
		vertexShader: `
      uniform float neutral,halfWidth;
      #ifdef LIP_STROKE
      uniform vec4 viewport,chin[2];
      attribute vec4 lipEdge;
      // A depth test hides occluded pixels but passes empty background.
      // Trace the crease ray down to the chin and taper the paint before
      // it crosses the silhouette. Each row is a conservative chord.
      float chinDepth(vec3 p,vec3 eye,float y,float stepSize,vec4 profile){
        vec2 at=p.xz-eye.xz*(p.y-y)/eye.y;
        float x=abs(at.x)/stepSize;
        int i=int(min(x,2.));
        return min((3.-x)*stepSize,mix(profile[i],profile[i+1],x-float(i))-at.y);
      }
      #endif
      varying vec4 pigment;
      void main(){
        vec3 axis=normalize(vec3(modelViewMatrix[0][2],modelViewMatrix[1][2],modelViewMatrix[2][2]));
        float turn=smoothstep(.58,.99,abs(axis.x)/max(.0001,length(axis.xz)));
        float x=abs(position.x);
        // Let the far corner recede behind the cheek before
        // the near corner moves into profile.
        float start=mix(-halfWidth-.092,.118,neutral*turn);
        float end=halfWidth+mix(.008,.096*turn-.006,neutral);
        float visible=smoothstep(start-.007,start+.007,position.x*sign(axis.x))*(1.-smoothstep(end-.008,end+.008,x));
        pigment=color;
        pigment.a*=visible;
        gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        #ifdef LIP_STROKE
        // From above the lip can turn edge-on and reverse winding.
        // Enforce a minimum width perpendicular to the projected crease,
        // with its original centre depth and taper. A distant mouth still
        // shrinks with the head. Leave profiles and speech alone.
        if(neutral>.78&&dot(lipEdge,lipEdge)>0.){
          vec3 c=position-vec3(0.,lipEdge.xy);
          vec4 view=modelViewMatrix*vec4(c,1.);
          vec3 eye=projectionMatrix[2][3]==0.?axis:normalize((vec4(-view.xyz,0.)*modelViewMatrix).xyz);
          float high=smoothstep(.78,.99,neutral)*smoothstep(.2,.55,eye.y)*(1.-smoothstep(.65,.98,turn));
          if(high<=0.)return;
          float inside=max(chinDepth(c,eye,.04,.035,chin[0]),chinDepth(c,eye,.10,.065,chin[1]));
          pigment.a*=mix(1.,smoothstep(.001,.008,inside),high);
          float amount=high*smoothstep(.15,.4,eye.z)*(1.-smoothstep(.2,.9,turn));
          if(lipEdge.x==0.||amount<=0.)return;
          mat4 mvp=projectionMatrix*modelViewMatrix;
          vec4 anchor=projectionMatrix*view;
          vec4 tangent=mvp*vec4(1.,lipEdge.zw,0.);
          vec2 px=.5*viewport.zw;
          vec2 t=(tangent.xy*anchor.w-anchor.xy*tangent.w)*px;
          vec2 up=vec2(-t.y,t.x)/max(length(t),.00001);
          float scale=px.y*projectionMatrix[1][1]*length(modelViewMatrix[1].xyz)/anchor.w;
          // The .00592-unit opaque core covers .95px at portrait size.
          float minimum=lipEdge.x*min(160.,.64*scale);
          vec2 delta=(gl_Position.xy/gl_Position.w-anchor.xy/anchor.w)*px;
          float projected=dot(delta,up)/minimum;
          anchor.xy+=up*minimum*anchor.w/px;
          gl_Position=mix(gl_Position,anchor,amount*(1.-smoothstep(.65,1.,projected)));
        }
        #endif
      }`,
		fragmentShader: `
      varying vec4 pigment;
      void main(){
        gl_FragColor=pigment;
        #include <colorspace_fragment>
      }`
	});
	if (neutral) material.defines = { LIP_STROKE: 1 };
	const mesh = new T.Mesh(geometry, material);
	const updateEdges = neutral && lipEdges(mesh, rows, viewport, depth);
	mesh.name = name;
	group.add(mesh);
	let id = 0;
	function point(x, y, tint, alpha = 1) {
		position.setXYZ(id, x, y, depth(x, y) + clearance);
		color.setXYZW(id++, tint.r, tint.g, tint.b, alpha);
	}
	return (draw) => {
		id = 0;
		for (let i = 0; i <= segments; i++) draw(2 * i / segments - 1, point);
		if (neutral?.value > .78) updateEdges();
		position.needsUpdate = color.needsUpdate = true;
		geometry.computeBoundingSphere();
	};
}
function createAnimeMouth(depth) {
	const group = new T.Group();
	group.name = "Anime articulation";
	const neutral = { value: 1 }, halfWidth = { value: 0 };
	const mouth = ribbon(group, "Mouth · lip line, enamel, cavity and tongue", 56, 18, depth, .0026, neutral, halfWidth);
	const nose = ribbon(group, "Nose · underside accent", 10, 5, depth, .0015);
	const ink = new T.Color(9656649), shade = new T.Color(0xc07968);
	const enamel = new T.Color(0xfff4ec), throat = new T.Color(5710643);
	const tongue = new T.Color(0xe27f82), root = new T.Color(0xbb5566);
	const upper = new T.Color();
	let lastJaw, lastSmile, lastPucker;
	function update({ jawOpen = 0, smile = 0, pucker = 0 } = {}) {
		if (lastJaw === jawOpen && lastSmile === smile && lastPucker === pucker) return;
		lastJaw = jawOpen;
		lastSmile = smile;
		lastPucker = pucker;
		const jaw = sat(jawOpen), round = sat(pucker), grin = sat(smile) * (1 - round);
		const width = .071 + .024 * grin - .041 * round + .002 * jaw;
		halfWidth.value = width;
		const opened = smooth(.01, .18, jaw);
		neutral.value = (1 - opened) * (1 - grin) * (1 - round);
		upper.copy(ink).lerp(throat, .8 * opened);
		mouth((u, point) => {
			const x = (width + .092 * neutral.value) * u, t = u * u, falloff = Math.sqrt(1 - t);
			const top = .1517 + (.003 + .014 * grin) * t + .004 * grin - .002 * round - .075 * jaw * (.13 * (1 - grin) + .34 * round) * (1 - falloff);
			const height = .075 * jaw * falloff * (1 - .38 * t * (1 - round));
			const bottom = top - height;
			const edge = (.0037 + 6e-4 * round) * Math.pow(falloff, .64);
			const gap = neutral.value * (1 - smooth(.004, .024, Math.abs(x)));
			const weight = (.72 + .28 * opened) * (1 - .91 * gap);
			point(x, top + 1.8 * edge, upper, 0);
			point(x, top + .8 * edge, upper, weight);
			point(x, top, upper, weight);
			const teeth = height * (.16 + .18 * grin) * (1 - round) * (1 - smooth(.55, .95, Math.abs(u)));
			point(x, top, enamel, opened);
			point(x, top - teeth, enamel, opened);
			point(x, top - teeth, throat, opened);
			const tip = bottom + height * .42 * (1 - t * (1 - .61 * round));
			const high = top - teeth;
			point(x, (2 * high + tip) / 3, throat, opened);
			point(x, (high + 2 * tip) / 3, throat, opened);
			point(x, tip, throat, opened);
			point(x, tip, tongue, opened);
			point(x, (tip + bottom) / 2, tongue, opened);
			point(x, bottom, root, opened);
			point(x, bottom, ink, weight);
			point(x, bottom - .8 * edge, ink, weight);
			point(x, bottom - 1.8 * edge, ink, 0);
			const low = top - .075 * jaw - .029;
			point(x, low + .014, shade, 0);
			point(x, low, shade, .31 * (1 - smooth(0, .65, Math.abs(x / width))));
			point(x, low - .013, shade, 0);
		});
		nose((u, point) => {
			const x = .009 * u, y = .252 - .003 * u;
			const opacity = .65 * (1 - u * u) ** 2;
			point(x, y + .025, shade, 0);
			point(x, y + .007, shade, opacity * .59);
			point(x, y, ink, opacity);
			point(x, y - .004, shade, opacity * .63);
			point(x, y - .011, shade, 0);
		});
	}
	function dispose() {
		for (const mesh of group.children) {
			mesh.geometry.dispose();
			mesh.material.dispose();
		}
		group.removeFromParent();
		group.clear();
	}
	update();
	return {
		group,
		update,
		dispose
	};
}
// tools/humanoit/src/portrait/anime-neck.js
var turn = 2 * Math.PI;
var columns = 128;
Array.from({ length: columns }, (_, i) => i * turn / columns);
// tools/humanoit/src/portrait/anime.js
function createAnimeRig() {
	const group = new T.Group();
	group.name = "Anime face rig";
	const skin = new T.ShaderMaterial({
		uniforms: {
			...animeUniforms(),
			skin: { value: new T.Color("#e7bbaa") },
			jawOpen: { value: 0 },
			neckAxis: { value: new T.Vector3(0, 1, 0) },
			neckCenter: { value: new T.Vector3() },
			neckFade: { value: new T.Vector4() }
		},
		vertexShader: `
      ${animeKeyGLSL}
      varying vec3 local,viewNormal,fold,axis,sight,toEye,headLight,headFill;
      varying float neckAmount;
      attribute vec3 ear;
      attribute float neck;
      varying vec4 headClip;
      void main(){
        local=position;
        vec3 key=animeKey();
        headLight=normalize((vec4(key,0.)*modelMatrix).xyz);
        headFill=normalize((vec4(key*vec3(-1.,1.,-1.),0.)*modelMatrix).xyz);
        neckAmount=neck;
        axis=normalize(vec3(modelViewMatrix[0][2],modelViewMatrix[1][2],modelViewMatrix[2][2]));
        fold=ear;
        viewNormal=normalMatrix*normal;
        vec4 view=modelViewMatrix*vec4(position,1.);
        toEye=-view.xyz;
        sight=projectionMatrix[2][3]==0.?vec3(0.,0.,1.):-view.xyz;
        gl_Position=projectionMatrix*view;
        headClip=gl_Position;
      }`,
		fragmentShader: `
      ${animeLightingGLSL}
      ${headEnvelopeGLSL}
      uniform vec3 skin,neckAxis,neckCenter;
      uniform float jawOpen;
      uniform vec4 neckFade;
      varying vec3 local,viewNormal,fold,axis,sight,toEye,headLight,headFill;
      varying float neckAmount;
      void main(){
        vec3 n=normalize(viewNormal);
        // The broad planes of the skull receive the light. The small
        // eye socket and lip normals never get a vote on a face shadow.
        float front=smoothstep(-.22,.31,local.z);
        float base=local.y+.445*front-.01;
        float feather=.016+.109*animeSoftness;
        // Turn the cheek up into the ear. Move its light boundary with
        // the same hinge as the surface and roll it with the studio key.
        float z=local.z;
        float floorY=.21-z*(1.8-z*(7.2-12.*z));
        floorY-=.09*jawOpen*(1.-smoothstep(.09,.24,floorY))*smoothstep(.102,.294,z);
        floorY+=.043*(headLight.y-.7)-.12*local.x*headLight.x;
        float cheekZone=smoothstep(.065,.145,abs(local.x))*smoothstep(-.045,.015,z)*
          (1.-smoothstep(.211,.282,z))*(1.-smoothstep(.195,.292,local.y));
        float band=max(.006+.025*animeSoftness,.5*fwidth(local.y-floorY));
        float chin=smoothstep(-band,band,local.y-floorY);
        float soft=mix(smoothstep(.374-feather,.374+feather,base),chin,cheekZone);
        vec3 plane=normalize((local-vec3(0.,.48,0.))*vec3(1.29,1.,1.));
        float key=.86+.14*smoothstep(-.34,.8,dot(plane,headLight));
        // Two mirrored, head-local shadow boundaries describe the
        // forehead, cheek and bridge. Azimuth moves the terminator
        // sideways. Elevation independently controls the jaw accent.
        float lateral=-clamp(18.*headLight.x,-1.,1.)*local.x;
        float horizontal=length(headLight.xz);
        float yaw=acos(clamp(headLight.z/max(.00001,horizontal),-1.,1.));
        float bridge=.046*exp(-pow(abs(local.y-.305)*15.,2.));
        float temple=.064*exp(-pow(abs(local.y-.47)*9.,2.));
        float distanceToShadow=lateral+.295*yaw-.49+temple-bridge;
        float side=smoothstep(-feather,feather,distanceToShadow);
        // Carry a sidelight around the temple instead of fading a
        // detached patch to zero at the edge of the facial plane.
        float cap=1.-smoothstep(-.18,.14,dot(plane,headLight));
        float portrait=smoothstep(-.06,.26,local.z)*(1.-smoothstep(.54,.79,local.y));
        float power=smoothstep(.004,.22,horizontal)*smoothstep(.27,.79,yaw);
        float face=mix(cap,side,portrait)*power*smoothstep(-.28,-.06,local.z);
        float jaw=(1.-smoothstep(.0,.086,local.y))*smoothstep(-.38,.18,local.z);
        float accent=.19*jaw*smoothstep(-.16,.89,headLight.y);
        float k=soft*key*(1.-min(.83,animeFaceLight*(1.14*face+2.*accent)));
        // Fade out the painted boundary at the temples. The rear skull
        // catches the studio key and counterlight on a smooth ellipsoid.
        vec3 dome=normalize((local-vec3(0.,.607,-.012))*vec3(1.48,1.,1.18));
        float sky=dot(dome,headLight);
        float bounce=dot(dome,headFill);
        float diff=sky-bounce;
        float lift=.5*(sky+bounce+sqrt(diff*diff+.182))+
          dome.x*(.08*dome.x+.67*headLight.x);
        float blur=.048+.158*animeSoftness;
        float broad=smoothstep(-.17,.96,lift);
        float spot=smoothstep(.21-blur,.21+blur,lift);
        float curved=mix(broad,spot,.54+.32*animeBands);
        float nape=(1.-smoothstep(.17,.29,local.y))*(1.-smoothstep(.05,.32,abs(local.x)));
        float rearKey=curved*(.92+.08*smoothstep(.3,.92,lift))*(1.-.17*nape);
        k=mix(rearKey,k,smoothstep(-.262,-.066,local.z));
        vec3 shadowTone=mix(vec3(.95,1.045,1.06),vec3(1.01,.725,.664),animeWarmth);
        vec3 day=vec3(1.175,1.546,1.586);
        vec3 color=skin*mix(day,shadowTone,min(1.4,2.*animeShadow*(1.-k)));
        vec2 cheek=(vec2(abs(local.x),local.y)-vec2(.219,.296))*vec2(9.,16.);
        color=mix(color,vec3(1.,.32,.26),.20*exp(-dot(cheek,cheek))*front);
        bool earSurface=dot(fold,fold)>.5;
        // Use the exterior of each projected shell, never a grazing
        // normal on an interior landmark. The ears have their own rim.
        float ink=headOutline(2.*animeInk,earSurface?.022:.0075);
        if(earSurface){
          // A curved inner fold runs from the root to the concha.
          vec2 p=fold.xy;
          float d=length((p-vec2(-.111,.13))*vec2(1.18,1.));
          float hollow=1.-smoothstep(.282,.897,d);
          float lip=(1.-smoothstep(.014,.1,abs(d-.67)))*smoothstep(-.46,.08,p.y);
          float inner=(1.-smoothstep(.017,.088,abs(d-.51)))*smoothstep(.22,.48,p.y);
          // The outer bowl and the projecting tragus meet below
          // the opening. Scale their strokes by the local slope.
          float ridge=p.x-.306+.112*cos(12.*(p.y-.081));
          float line=(1.-smoothstep(.025,.115,abs(ridge)))*(1.-smoothstep(.29,.47,abs(p.y-.01)));
          float rim=p.x+.57-4.3*p.y*p.y;
          float curve=abs(rim)*inversesqrt(1.+74.*p.y*p.y);
          float foldInk=(1.-smoothstep(.012,.065,curve))*(1.-smoothstep(.19,.36,p.x));
          float bowl=smoothstep(-.2,.27,ridge)*(1.-smoothstep(.28,.63,d));
          float outer=smoothstep(-.08,.36,fold.z);
          vec3 baseTone=mix(vec3(1.03,1.,1.07),vec3(1.17,1.35,1.40),smoothstep(-.85,-.14,fold.z));
          // Carry the head tone into the root. Restrict warm reflected
          // light and painted line work to the thin outer fold.
          vec3 earTone=skin*mix(baseTone,vec3(.868,.711,.68),outer*hollow);
          float rimLight=smoothstep(.54,.93,d)*(1.-smoothstep(.43,.88,p.x));
          color=mix(color,earTone,.37+.46*outer);
          color+=skin*vec3(.13,.019,.006)*animeWarmth*rimLight;
          float pigment=max(lip*.638+inner*.4,max(line*.55,foldInk*.33)+bowl*.13);
          color*=1.-outer*min(.92,2.*animeDetailInk*pigment);
          ink*=1.-smoothstep(.69,.94,p.x);
        }
        if(neckAmount>-.5){
          // The collar flares into the shoulders. A grazing normal on
          // this slope can draw a second edge inside the neck. Only
          // admit ink near the two flanks of the rotating neck axis.
          vec3 p=local-neckCenter;
          vec3 radius=p-neckAxis*dot(p,neckAxis);
          vec3 turn=axis-neckAxis*dot(axis,neckAxis);
          float inward=abs(dot(radius,turn))/max(.0001,length(radius)*length(turn));
          float flank=1.-smoothstep(.21,.51,inward);
          float rearJoin=smoothstep(.56,.93,neckAmount)*smoothstep(.19,.82,-axis.z);
          ink=animeOutline(n,normalize(sight),toEye)*flank*(1.-rearJoin);
          // Light the collar once and place the line after blending.
          vec3 lower=animeThroat(skin,dot(n,mat3(viewMatrix)*animeKey()),.115);
          // Use the moving neck cylinder for the broad shadow. The
          // stepped edge of the source cut must not draw a forked line.
          vec3 outward=radius/max(.0001,length(radius));
          float keySide=dot(outward,headLight);
          float fillSide=dot(outward,headFill);
          float level=dot(neckAxis,headLight);
          float anterior=smoothstep(-.2,.99,outward.z);
          float arch=smoothstep(.58,1.,-outward.z);
          // Roll the jaw shadow around the throat. Leave the nape
          // exposed to the counterlight below the base of the skull.
          float reach=.586+.12*arch-.506*anterior+.087*(.7-level)+.033*fillSide;
          float tilt=outward.x*headLight.x;
          reach+=.08*arch*tilt;
          float edge=.072+.156*animeSoftness+.13*arch;
          float under=smoothstep(reach-edge,reach+edge,mix(neckAmount,.25+2.18*dot(p,neckAxis),.75*anterior));
          float indirect=mix(keySide,.2+.8*fillSide,(1.-anterior)*(1.-under));
          float contact=.11+under*(.58+.61*anterior)*smoothstep(-.45,.85,level);
          contact+=.17*arch*smoothstep(.08,.6,neckAmount)*(1.-under)*smoothstep(.03,.98,level);
          contact*=1.-.56*anterior;
          contact+=.035*smoothstep(-.3,.35,tilt)*arch;
          vec3 throat=animeThroat(skin,indirect,contact);
          float collar=neckAmount<.25?smoothstep(0.,1.,dot(neckFade,vec4(local,1.))):1.;
          vec3 shaded=animeChinShade(mix(lower,throat,collar),skin,local,headLight,jawOpen);
          color=mix(shaded,color,smoothstep(.66,1.,neckAmount));
        }
        color=mix(color,vec3(.13,.047,.039),ink*smoothstep(0.,.18,animeInk));
        gl_FragColor=vec4(color,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
	});
	const surface = createAnimeSurface(skin);
	for (const { geometry } of surface.group.children) {
		const n = geometry.attributes.position.count;
		if (!geometry.attributes.neck) geometry.setAttribute("neck", new T.Int8BufferAttribute(new Int8Array(n).fill(-1), 1));
		if (!geometry.attributes.ear) geometry.setAttribute("ear", new T.Int8BufferAttribute(n * 3, 3));
	}
	const profiles = surface.group.children.map((shell) => {
		const profile = headEnvelope(shell.geometry);
		Object.assign(skin.uniforms, profile.uniforms);
		shell.onBeforeRender = (_, scene, camera) => {
			profile.update(shell, camera);
			Object.assign(skin.uniforms, profile.uniforms);
			skin.uniformsNeedUpdate = true;
		};
		return profile;
	});
	const eyes = createAnimeEyes(surface.depth), mouth = createAnimeMouth(surface.depth);
	group.add(surface.group, eyes.group, mouth.group);
	let key, style = {};
	function update(channels, color, appearance) {
		if (appearance) style = appearance;
		if (color) skin.uniforms.skin.value.set(color);
		const next = JSON.stringify([channels, style]);
		if (key === next) return;
		skin.uniforms.jawOpen.value = T.MathUtils.clamp(channels.jawOpen ?? 0, 0, 1);
		surface.update(channels);
		eyes.update(channels, style);
		mouth.update(channels);
		key = next;
	}
	function dispose() {
		for (const profile of profiles) profile.dispose();
		eyes.dispose();
		mouth.dispose();
		surface.dispose();
		skin.dispose();
		group.removeFromParent();
	}
	function projectChin(uniforms, camera) {
		uniforms.animeHead.value = group.visible;
		if (!group.visible) return;
		uniforms.animeViewToHead.value.copy(group.matrixWorld).invert().multiply(camera.matrixWorld);
		uniforms.animeJawOpen.value = skin.uniforms.jawOpen.value;
	}
	update({});
	const bridge = eyes.level + .02;
	return {
		group,
		head: surface.head,
		update,
		dispose,
		projectChin,
		shading: (look) => updateAnimeUniforms(skin.uniforms, look),
		eyeSeat: new T.Vector3(0, bridge, surface.depth(0, bridge))
	};
}
// tools/humanoit/src/portrait/scalp.js
var half = PI * .5;
var O = new T.Vector3(0, 10, 10);
var lo = -1.15;
function scalpRadius({ anchor: p, triangles: f }) {
	const w = 184, h = 100;
	const r = /* @__PURE__ */ new Float32Array(18400);
	const s = new Float32Array(p.length);
	for (let i = 0; i < p.length; i += 3) {
		const dx = 1e3 * p[i], dy = 1e3 * p[i + 1] - 1610, dz = 1e3 * p[i + 2] - 10;
		if (dy < -125 || abs(dx) > 95) continue;
		const radius = sqrt(dx * dx + dy * dy + dz * dz);
		s[i] = (Math.atan2(dx, dz) / TAU + .5) * w;
		s[i + 1] = (Math.asin(dy / radius) - lo) / (half - lo) * 99;
		s[i + 2] = radius;
	}
	for (let j = 0; j < f.length; j += 3) {
		const a = 3 * f[j], b = 3 * f[j + 1], c = 3 * f[j + 2];
		if (!s[a + 2] || !s[b + 2] || !s[c + 2]) continue;
		const ax = s[a], ay = s[a + 1];
		let bx = s[b] - ax, cx = s[c] - ax;
		bx -= w * Math.round(bx / w);
		cx -= w * Math.round(cx / w);
		const by = s[b + 1] - ay, cy = s[c + 1] - ay;
		const det = bx * cy - by * cx;
		if (abs(det) < 1e-9) continue;
		const x0 = Math.ceil(ax + min(0, bx, cx)), x1 = Math.floor(ax + max(0, bx, cx));
		const y0 = max(0, Math.ceil(ay + min(0, by, cy))), y1 = min(99, Math.floor(ay + max(0, by, cy)));
		for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
			const u = ((x - ax) * cy - (y - ay) * cx) / det;
			const v = ((y - ay) * bx - (x - ax) * by) / det;
			if (u < 0 || v < 0 || u + v > 1) continue;
			const d = s[a + 2] * (1 - u - v) + s[b + 2] * u + s[c + 2] * v;
			const k = y * w + (x + w) % w;
			if (!r[k] || r[k] > d) r[k] = d;
		}
	}
	for (let i = 0; i < w; i++) r[18216 + i] = 109.9;
	const temp = new Float32Array(r.length);
	for (let pass = 0; pass < 3; pass++) {
		for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
			const k = j * w + i;
			const a = r[k + (i + 1 === w ? -183 : 1)], b = r[k + (i === 0 ? 183 : -1)];
			const c = r[k + (j ? -184 : 0)], d = r[k + (j + 1 < h ? w : 0)];
			const count = +(a > 0) + +(b > 0) + +(c > 0) + +(d > 0);
			const avg = (a + b + c + d) / (count || 1);
			temp[k] = r[k] ? lerp(r[k], avg, .39) : avg;
		}
		r.set(temp);
	}
	return (a, b) => {
		const x = (a / TAU + .5) * w, y = sat((b - lo) / (half - lo)) * 99;
		const i = Math.floor(x), j = min(98, Math.floor(y));
		const k = j * w + (w + i) % w, l = j * w + (w + i + 1) % w;
		return lerp(lerp(r[k], r[l], x - i), lerp(r[k + w], r[l + w], x - i), y - j);
	};
}
var knots = [
	[0, .485],
	[10, .512],
	[18, .508],
	[25, .487],
	[33, .445],
	[41, .343],
	[47, .298],
	[52, .258],
	[56, .194],
	[61, .165],
	[65, .104],
	[68, .044],
	[70, -.041],
	[72, -.156],
	[73, -.18],
	[74, -.168],
	[75, -.125],
	[77, .017],
	[81, .063],
	[89, .087],
	[96, .098],
	[101, .072],
	[104, .03],
	[107, -.163],
	[111, -.362],
	[118, -.531],
	[124, -.618],
	[135, -.735],
	[148, -.818],
	[163, -.883],
	[180, -.891]
];
function hairline(a, crop) {
	const u = abs(a) * 180 / PI;
	let i = 0;
	while (i < knots.length - 2 && knots[i + 1][0] < u) i++;
	const t = sat((u - knots[i][0]) / (knots[i + 1][0] - knots[i][0]));
	return lerp(knots[i][1], knots[i + 1][1], t * .73 + .27 * t * t * (3 - 2 * t)) + (.009 * sin(7 * a) + .004 * sin(17 * a + .26) + .006 * sin(12 * a) + .003 * sin(37 * a) + .004 * sin(53 * a + .69) + .002 * sin(76 * a)) + .037 * bell(u / 29) + (crop ? .085 * bell((u - 31) / 13.2) + .023 * bell(u / 18) - .068 * bell((u - 73) / 2.48) + .047 * smooth(110, 160, u) : 0);
}
function chart(radius, crop) {
	const b = crop ? .82 : 1.03;
	const axis = new T.Vector3(0, sin(b), -cos(b)), front = new T.Vector3(0, cos(b), sin(b));
	function sample(a, latitude, out) {
		const c = cos(latitude), x = c * sin(a), y = sin(latitude), z = c * cos(a);
		const along = latitude - hairline(a, crop);
		const alpha = Math.atan2(x, y * front.y + z * front.z);
		const rho = Math.acos(max(-1, min(1, y * axis.y + z * axis.z)));
		const growth = smooth(-.035, .292, along);
		const brow = smooth(.18, .59, z);
		const seal = smooth(.14, .74, rho);
		const crown = smooth(.202, .963, y);
		const bias = crop ? -.32 : .062;
		const f = alpha + (crop ? .34 : .069) * crown * brow + .074 * sin(2.37 * rho + 1.87) * sin(2 * alpha) + .021 * sin(5 * alpha + rho);
		const wave = f + seal * (.018 * sin(f * 6 + rho * 3.47) + .012 * sin(f * 9 + rho * 2.1));
		const part = bell((f - bias) / .041) * brow;
		const ridge = .72 * sin(19 * wave + .84) + seal * (.31 * sin(34 * wave + .73 * rho) + .09 * sin(54 * wave));
		const torch = seal * (.375 + .625 * crown);
		let volume = crop ? 1.32 + 7.2 * crown + 7.4 * brow * crown : 5.84 + 4.07 * crown + 1.32 * brow;
		volume += (crop ? 2.2 : 1.4) * ridge * torch - (crop ? 3.74 : 2.84) * part;
		const head = radius(a, latitude);
		const r = head + lerp(crop ? .38 : -.52, volume, growth) + (crop ? .46 : .93) * bell((along - .074) / .074);
		out.lift = r - head;
		out.x = O.x + x * r;
		out.y = O.y + y * r;
		out.z = O.z + z * r;
		out.nx = x;
		out.ny = y;
		out.nz = z;
		out.flow = wave;
		out.rho = rho;
		out.tone = (1.26 + .53 * growth + .33 * ridge * torch + .16 * seal * sin(52 * wave)) * (1 - .4 * part);
		out.tone *= .76 + .24 * smooth(-.8, 0, y);
		out.tone *= .7 + .3 * seal;
		out.fade = crop ? .82 * (1 - brow) * (1 - smooth(.03, .44, y)) * (1 - smooth(-.041, .566, along)) : 0;
		return out;
	}
	return {
		axis,
		front,
		origin: O,
		pole: O.clone().addScaledVector(axis, radius(PI, b) + 9.1),
		sample
	};
}
// tools/humanoit/src/portrait/groom.js
function grow(field, crop, a) {
	const b = hairline(a, crop);
	const x = sin(a) * cos(b), y = sin(b), z = cos(a) * cos(b);
	const { axis: n, front: f } = field;
	const alpha = Math.atan2(x, y * f.y + z * f.z);
	const rho = Math.acos(y * n.y + z * n.z);
	const sample = (distance, slide, out) => {
		const r = rho - distance * .01;
		const k = alpha + slide / (max(.16, sin(r)) * 92);
		const v = cos(k) * sin(r), w = cos(r);
		const phi = Math.asin(v * f.y + w * n.y);
		const azimuth = Math.atan2(sin(k) * sin(r), v * f.z + w * n.z);
		field.sample(azimuth, phi, out);
	};
	sample.lengthMM = 100 * rho;
	return sample;
}
function locks(field, crop, buf, rand) {
	const count = crop ? 34 : 29;
	const q = {};
	for (let i = 0; i < count; i++) {
		const a = (crop ? 2.39 : 2.28) * ((i + rand()) / count - .5);
		const front = max(0, cos(a));
		const top = front * front;
		const growAt = grow(field, crop, a);
		const len = (crop ? 48 + 67 * top : growAt.lengthMM - 12) * (.76 + .19 * rand());
		const start = (crop ? .25 : 1.32) + rand() * 11;
		const width = (2.81 + rand() * 4.27) * (crop ? .86 + top * .33 : 1);
		const shade = .89 + .32 * rand();
		const height = (.57 + rand() * .92) * (crop ? .57 + top * 1.64 : .57 + .2 * front);
		const seed = rand();
		const dx = (rand() - .5) * 7.23;
		const m = 30, n = 4;
		for (let j = 0; j <= m; j++) {
			const u = j / m, swell = pow(sin(PI * u), .93);
			const sweep = crop ? -29.25 * top * u : 3.8 * sin(a * 2.7) * u;
			const shift = dx * swell + 2.16 * sin(8 * u + seed * 2) * swell + sweep;
			for (let k = 0; k <= n; k++) {
				const across = k / n * 2 - 1;
				const off = across * width * (.04 + .96 * swell);
				growAt(start + u * len, shift + off, q);
				const h = height * swell * (1 - across * across) - .27;
				const t = q.tone * (.879 + .18 * (1 - across * across)) * shade;
				buf.vertex(q.x + q.nx * h, q.y + q.ny * h, q.z + q.nz * h, seed + off / 40, u * len / 103, t);
			}
			if (j) buf.connect(buf.size - 10, 5);
		}
	}
}
function fineStrands(field, crop, buf, rand) {
	const q = {}, p = new T.Vector3(), last = p.clone(), n = p.clone(), w = p.clone();
	const count = 713;
	for (let i = 0; i < count; i++) {
		const a = TAU * ((i + rand()) / count - .5);
		if (crop && abs(a) > 1.29) continue;
		const fly = rand() > .946;
		const width = (.055 + .129 * rand()) * (fly ? .61 : 1);
		const start = fly ? rand() * 19 : -rand() * 4.4;
		const len = fly ? 31 + 43 * rand() : 7.3 + 11 * rand();
		const shift = (rand() - .5) * (fly ? 14 : 6.5);
		const shade = 1.31 + 1.27 * rand();
		const growAt = grow(field, crop, a);
		const turns = fly ? 12 : 6;
		const phase = rand() * TAU;
		const h = fly ? 1.74 + 4.37 * rand() : .41 + .57 * rand();
		for (let j = -1; j <= turns; j++) {
			const u = j / turns;
			growAt(start + u * len, shift * u + .79 * sin(PI * u) * sin(u * 4.7 + phase), q);
			const lift = max(.36 - q.lift, 0) + h * sin(PI * u) - .22;
			n.set(q.nx, q.ny, q.nz);
			p.set(q.x, q.y, q.z).addScaledVector(n, lift);
			if (j >= 0) {
				const radius = width * (.074 + .926 * sin(PI * pow(u, .8)));
				w.subVectors(p, last).cross(n).normalize().multiplyScalar(radius);
				for (const side of [-1, 1]) buf.vertex(p.x + w.x * side, p.y + w.y * side, p.z + w.z * side, a + .001 * side, u, shade * (.66 + .34 * u));
				if (j) buf.connect(buf.size - 4, 2);
			}
			last.copy(p);
		}
	}
}
function temple(field, side, buf, rand) {
	const q = {};
	for (let i = 0; i < 18; i++) {
		const cluster = i < 11 ? 0 : 1;
		const x = 1.122 + cluster * .069 + rand() * .074;
		const amount = rand(), shift = rand() * 2.2 - 1.1;
		const w = i === 0 || i === 11 ? .62 : .107 + .193 * amount;
		const h = .347 + rand() * .279 - .105 * cluster;
		const c = 1.04 + rand() * .8;
		for (let j = 0; j <= 22; j++) {
			const t = j / 22;
			const a = (x + .086 * sin(PI * t * 1.81) + .051 * t) * side;
			const b = .257 - h * t;
			field.sample(a, b, q);
			const rise = -.51 + max(0, .46 - q.lift) + sin(PI * t) * (4.5 + shift) + 3.96 * t * t;
			const taper = w * (1 - .96 * t * t);
			for (const k of [-1, 1]) {
				const off = taper * k * side;
				buf.vertex(q.x + q.nx * rise + off * cos(a), q.y + q.ny * rise, q.z + q.nz * rise - off * sin(a), amount + .0017 * k, t, c);
			}
			if (j) buf.connect(buf.size - 4, 2, side > 0);
		}
	}
}
function whorl(field, buf) {
	const { axis, front } = field;
	const n = 114, m = 29, q = {};
	for (let j = 0; j <= m; j++) {
		const v = j / m;
		const rho = 8e-4 + .653 * v;
		const sweep = 1.07 * pow(1 - v, 2.16);
		for (let i = 0; i <= n; i++) {
			const u = TAU * (i / n - .5);
			const a = u + sweep + .051 * sin(4 * u + .36) * sin(PI * v);
			const x = sin(rho) * sin(a);
			const y = sin(rho) * cos(a);
			const z = cos(rho);
			const azimuth = Math.atan2(x, front.z * y + axis.z * z);
			const lat = Math.asin(front.y * y + axis.y * z);
			field.sample(azimuth, lat, q);
			const w = lerp(u, q.flow - Math.round((q.flow - a) / TAU) * TAU, smooth(.018, .471, rho));
			const wave = .736 * sin(11 * w + 6 * rho) + .438 * cos(16 * w + .7) + .256 * sin(25 * w - rho * 6);
			const t = bell((rho - .086) / .343);
			const lift = 4.37 * t - .77 + 1.19 * wave * t * smooth(.006, .133, rho);
			const tone = q.tone * (.73 + .27 * smooth(0, .123, rho) + wave * .213 * t);
			buf.vertex(q.x + lift * q.nx, q.y + lift * q.ny, q.z + lift * q.nz, 12 * w / TAU, rho * 1.12, tone);
		}
		if (j) buf.connect(buf.size - 230, 115, true);
	}
}
function groom(field, crop) {
	const rand = random(crop ? 46547 : 192384);
	const broad = new Surface(), edge = new Surface();
	locks(field, crop, broad, rand);
	if (crop) whorl(field, broad);
	fineStrands(field, crop, edge, rand);
	if (!crop) for (const side of [-1, 1]) temple(field, side, edge, rand);
	return {
		locks: broad,
		edge
	};
}
function chignon(field) {
	const buf = new Surface();
	const { pole, axis, front } = field;
	const right = new T.Vector3(1, 0, 0), p = right.clone();
	function vertex(x, y, z, u, v, t) {
		p.copy(pole).addScaledVector(right, x).addScaledVector(front, y).addScaledVector(axis, z);
		buf.vertex(p.x, p.y, p.z, u, v, t);
	}
	function tube(n, m, point, flip = false) {
		for (let j = 0; j <= m; j++) {
			for (let i = 0; i <= n; i++) point(i / n, j / m);
			if (j) buf.connect(buf.size - 2 * (n + 1), n + 1, flip);
		}
	}
	tube(62, 12, (u, v) => {
		const a = TAU * u;
		const r = 17.41 + 4.1 * sin(PI * v) + .78 * sin(a * 6 + v);
		vertex(r * cos(a), r * sin(a), -10 + v * 23, u * 2 + .25 * v, v, .74 + .14 * sin(5 * a));
	}, true);
	function roll(u, v, lift) {
		const phase = u * TAU;
		const angle = phase + 3.62 * v - .15 * cos(4.31 * v + phase);
		const h = (PI - .002) * (v - .5), turn = cos(h);
		const wave = (2.04 * sin(5 * phase - .62 * v) + 1.24 * cos(9 * phase + 1.89 * v) + .64 * sin(16 * phase + v)) * smooth(.01, .52, turn);
		const volume = turn * (36.4 + wave + lift);
		const off = 5.12 * turn * cos(phase + v * 3.62 + .57);
		const z = 19.4 + sin(h) * (25.6 + wave * .72 + lift) + off - 6.1 * smooth(.806, .99, v);
		return [
			volume * cos(angle) + .94 * turn,
			volume * sin(angle),
			z
		];
	}
	tube(120, 42, (u, v) => {
		const a = TAU * u;
		const [x, y, z] = roll(u, v, 0);
		const light = .84 + .93 * pow(sin(PI * v), .79) + .32 * sin(5 * a - .62 * v) + .14 * sin(9 * a);
		vertex(x, y, z, u * 5 + .016 * sin(TAU * u * 7 + v * 2), v * 1.55, light);
	}, true);
	for (let i = 0; i < 7; i++) {
		const seed = (i + .125) / 7;
		tube(6, 36, (u, v) => {
			const t = sin(PI * v);
			const x = (u - .5) * 2;
			const q = seed + .056 * x + .038 * sin(seed * TAU + v * 6);
			const lift = -.73 + pow(t, .67) * (1 - x * x) * (2.39 + 1.23 * sin(2 * i));
			const [a, b, c] = roll(q, .078 + .87 * v, lift);
			vertex(a, b, c, .46 * u, v * 1.49, 1.41 + .36 * t + .17 * cos(i));
		}, true);
	}
	return buf;
}
// tools/humanoit/src/portrait/hair.js
function silk() {
	const rand = random(7562813);
	const samples = /* @__PURE__ */ new Float32Array(512);
	for (let i = 0; i < samples.length; i++) samples[i] = rand() - .5;
	const noise = (x, n) => {
		const p = x * n, i = Math.floor(p);
		return lerp(samples[(i + n) % n], samples[(i + n + 1) % n], p - i);
	};
	const tex = map(512, 128, (u, v) => {
		const phase = TAU * v;
		const f = u + .004 * sin(phase + TAU * 4 * u) + .002 * sin(phase * 2 + TAU * 8 * u);
		const t = .777 + .33 * noise(f, 256) + .19 * noise(f, 128) + .156 * noise(f, 64) + .207 * noise(f, 21) + .038 * cos(phase * 2 + f * TAU * 37) + .023 * (rand() - .5);
		return [
			t,
			t,
			t
		];
	}, true);
	tex.name = "Combed fibres";
	return tex;
}
function cap(field, crop) {
	const buf = new Surface();
	const steps = 244, top = PI * .5 - 1e-4;
	const s = {};
	buf.fade = [];
	let left;
	for (let i = 0; i <= steps; i++) {
		const a = (i / steps - .5) * TAU;
		const k = hairline(a, crop);
		const grid = [
			k,
			k + .015,
			k + .032
		];
		for (let j = Math.floor((top - k - .046) / .029); j >= 0; j--) grid.push(top - j * .029);
		const offset = buf.size;
		for (const b of grid) {
			field.sample(a, b, s);
			buf.vertex(s.x, s.y, s.z, s.flow / TAU * 12, s.rho * 1.12, s.tone);
			buf.fade.push(s.fade);
		}
		if (left) {
			let u = 0, v = 0;
			while (u + 1 < left.grid.length || v + 1 < grid.length) {
				const advanceLeft = (left.grid[u + 1] ?? 1e400) < (grid[v + 1] ?? 1e400);
				buf.tri.push(left.offset + u, offset + v, advanceLeft ? left.offset + ++u : offset + ++v);
			}
		}
		left = {
			grid,
			offset
		};
	}
	buf.wrap = left.grid.length;
	return buf;
}
function fineMap() {
	const rand = random(630125);
	const seeds = Float32Array.from({ length: 512 }, () => rand());
	const tex = map(512, 64, (u, v) => {
		const x = 512 * u + 2.1 * sin(v * 4.5 + u * TAU * 2) + 4.37 * v;
		const seed = seeds[(512 + Math.floor(x)) % 512];
		const root = .28 + .258 * seed + .017 * sin(u * TAU * 11) + .027 * sin(u * TAU * 5);
		const value = .704 + .15 * seed + .086 * sin(u * TAU * 11);
		return [
			value,
			value,
			value,
			smooth(root - .23, root + .25, v) * (1 - smooth(.71, 1, v))
		];
	});
	tex.wrapS = T.RepeatWrapping;
	tex.name = "Hairline feathering";
	return tex;
}
function fringe(field, crop) {
	const n = 320, m = 9, buf = new Surface();
	const q = {};
	buf.fade = [];
	for (let j = 0; j <= m; j++) {
		const t = j / m;
		for (let i = 0; i <= n; i++) {
			const start = TAU * (i / n - .5);
			const width = (crop ? .113 : .094) + .018 * bell(start / .73);
			const offset = (t - .61) * width;
			const a = start + offset * sin(start * 2) * .57;
			const b = hairline(start, crop) + offset;
			field.sample(a, b, q);
			const d = max(.61 - q.lift, .48);
			buf.vertex(q.x + d * q.nx, q.y + d * q.ny, q.z + d * q.nz, 12 * i / n, t, 1.47);
			buf.fade.push(min(1, q.fade * 1.06));
		}
		if (j) buf.connect((j - 1) * 321, 321);
	}
	return buf;
}
function normalMap(tex) {
	const { data, width, height } = tex.image;
	const bytes = new Uint8Array(data.length);
	for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
		const offset = (y * width + x) * 4;
		const h = (u, v) => data[4 * ((y + height + v) % height * width + (x + width + u) % width)] / 255;
		const nx = (h(-1, 0) - h(1, 0)) * .45, ny = (h(0, -1) - h(0, 1)) * .13;
		const k = 1 / Math.hypot(nx, ny, 1);
		bytes[offset] = 128 + 127 * nx * k;
		bytes[offset + 1] = 128 + 127 * ny * k;
		bytes[offset + 2] = 128 + 127 * k;
		bytes[offset + 3] = 255;
	}
	const normal = tex.clone();
	normal.source = new T.Source({
		data: bytes,
		width,
		height
	});
	normal.colorSpace = T.NoColorSpace;
	normal.name = "Fibre relief";
	normal.needsUpdate = true;
	return normal;
}
var combs = /* @__PURE__ */ new WeakMap();
function colourModel(root, mat, edgeMat, clay, dye, field) {
	const crown = {
		dye,
		center: field.origin.clone().multiplyScalar(.001),
		role: "crown"
	};
	crown.center.y += 1.6;
	const layers = [];
	let previousMode, previousColor, previousSkin;
	function add(fields, name, layer = "crown") {
		const edge = layer === "fringe";
		const obj = fields.mesh(name, edge ? edgeMat : mat);
		if (edge) obj.renderOrder = 2;
		if (layer === "roll") {
			obj.geometry.computeBoundingSphere();
			combs.set(obj, {
				dye,
				center: obj.geometry.boundingSphere.center,
				role: layer
			});
		} else combs.set(obj, layer === "crown" ? crown : { role: "fiber" });
		if (fields.wrap) {
			const n = obj.geometry.attributes.normal;
			const a = new T.Vector3(), b = a.clone();
			for (let i = 0; i < fields.wrap; i++) {
				const j = n.count - fields.wrap + i;
				a.fromBufferAttribute(n, i).add(b.fromBufferAttribute(n, j)).normalize();
				n.setXYZ(i, a.x, a.y, a.z);
				n.setXYZ(j, a.x, a.y, a.z);
			}
		}
		const attr = obj.geometry.attributes.color;
		const tones = new Float32Array(attr.count);
		for (let i = 0; i < tones.length; i++) tones[i] = attr.getX(i);
		layers.push({
			obj,
			edge,
			attr,
			tones,
			fade: fields.fade
		});
		root.add(obj);
	}
	function update({ skin, hairColor, mode }) {
		if (!(!previousColor?.equals(hairColor) || !previousSkin?.equals(skin) || previousMode !== mode)) return;
		const c = hairColor.toArray(), s = skin.toArray();
		for (const { obj, edge, attr, tones, fade } of layers) {
			if (mode === "clay") attr.array.fill(1);
			else for (let i = 0; i < attr.count; i++) {
				const alpha = fade ? fade[i] : 0;
				for (let j = 0; j < 3; j++) attr.array[3 * i + j] = min(1, lerp(c[j] * tones[i], s[j] * (edge ? .67 : .77), alpha));
			}
			attr.needsUpdate = true;
			obj.visible = !edge || mode === "studio";
			obj.material = mode === "clay" ? clay : edge ? edgeMat : mat;
		}
		previousMode = mode;
		previousColor = hairColor.clone();
		previousSkin = skin.clone();
	}
	return {
		add,
		update,
		root
	};
}
var classicCut = (name) => name === "bun" || name === "crop";
function hair(data, parent) {
	const radius = scalpRadius(data), tex = silk(), normal = normalMap(tex);
	const mat = new T.MeshPhysicalMaterial({
		map: tex,
		normalMap: normal,
		vertexColors: true,
		roughness: .669,
		ior: 1.39,
		anisotropy: .39,
		anisotropyRotation: PI * .5,
		sheen: 1,
		sheenRoughness: .54
	});
	mat.name = "Combed hair";
	const clay = new T.MeshStandardMaterial({
		color: new T.Color(.367, .365, .378),
		roughness: .72
	});
	clay.name = "Hair sculpt";
	const edgeTex = fineMap();
	const edgeMat = new T.MeshStandardMaterial({
		map: edgeTex,
		transparent: true,
		depthWrite: false,
		vertexColors: true,
		roughness: .87
	});
	edgeMat.name = "Fine hairline";
	const choices = {}, dye = new T.Color();
	const group = new T.Group();
	group.name = "Hair";
	parent.add(group);
	let style;
	function make(name) {
		const crop = name === "crop", field = chart(radius, crop);
		const root = new T.Group();
		root.name = crop ? "Swept crop" : "Pinned bun";
		const model = colourModel(root, mat, edgeMat, clay, dye, field);
		model.add(cap(field, crop), "Hairline and crown");
		model.add(fringe(field, crop), "Hairline", "fringe");
		const detail = groom(field, crop);
		model.add(detail.locks, "Swept locks");
		model.add(detail.edge, "Hairline wisps", "fiber");
		if (name === "bun") model.add(chignon(field), "Gathered chignon", "roll");
		return model;
	}
	return {
		group,
		update(options) {
			const { hair, hairColor } = options;
			if (style !== hair) {
				group.clear();
				if (classicCut(hair)) {
					if (!choices[hair]) choices[hair] = make(hair);
					group.add(choices[hair].root);
				}
				style = hair;
			}
			dye.copy(hairColor);
			mat.sheenColor.copy(hairColor).multiplyScalar(.12);
			choices[hair]?.update(options);
		},
		dispose() {
			group.clear();
			for (const model of Object.values(choices)) model.root.traverse((o) => o.geometry?.dispose());
			tex.dispose();
			normal.dispose();
			mat.dispose();
			clay.dispose();
			edgeMat.dispose();
			edgeTex.dispose();
		}
	};
}
// tools/humanoit/src/portrait/anime-hair.js
var size = .232;
var toComb = new Matrix4().makeScale(size, size, size).setPosition(0, 1.61 - .526 * size, .013248);
var fromComb = toComb.clone().invert();
function illustratedHair(rig, parent) {
	const face = rig.head.geometry;
	const groom = hair({
		anchor: face.attributes.position.clone().applyMatrix4(toComb).array,
		triangles: face.index.array
	}, parent);
	groom.group.name = "Illustrated hair";
	return groom;
}
function setLocal(node, matrix) {
	matrix.decompose(node.position, node.quaternion, node.scale);
	node.updateMatrix();
}
function animeHair(body, portrait, studio, rig) {
	const neutral = new Object3D(), followNeutral = follower(body.anchor, neutral);
	const relative = new Matrix4(), studioFit = new Matrix4(), identity = new Matrix4();
	let comb, classic = false, styled = false;
	function present(active) {
		portrait.creatorHair.visible = !(active && classic);
		if (comb) comb.group.visible = active && classic;
		if (styled) setLocal(studio.root, active ? studioFit : identity);
	}
	function update(m, options) {
		const visible = rig.group.visible;
		classic = visible && classicCut(options.hair);
		const fitted = visible && !classic && studio.root.visible;
		if (styled && !fitted) setLocal(studio.root, identity);
		styled = fitted;
		if (classic || styled) {
			rig.group.updateMatrix();
			relative.copy(portrait.group.matrix).invert().multiply(rig.group.matrix);
			if (classic) {
				comb ??= illustratedHair(rig, portrait.hair);
				comb.update(options);
				setLocal(comb.group, relative.multiply(fromComb));
			} else {
				followNeutral(m.restPositions, m.preview?.scalp?.anchor ?? m.head.anchor);
				studioFit.copy(rig.restMatrix).invert().multiply(neutral.matrix).premultiply(relative);
			}
		}
		present(true);
	}
	function dispose() {
		present(false);
		comb?.dispose();
		comb?.group.removeFromParent();
	}
	return {
		update,
		present,
		dispose
	};
}
export { animeHair, createAnimeRig };
