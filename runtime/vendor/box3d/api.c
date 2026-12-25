// The small door between Box3D (https://github.com/erincatto/box3d, MIT) and JavaScript. How it was built: BUILD.md
#include "box3d/box3d.h"
#include <stdint.h>
#include <stdlib.h>
#define OUT(n) __attribute__((export_name(#n))) n
#define MOST 8192
static b3WorldId W; static b3BodyId B[MOST]; static uint8_t used[MOST]; static int top = 0, open_ = 0; static float place[8 * MOST], pts[3 * 256], hits[7 * 512];
float* OUT(points)(void) { return pts; }
float* OUT(places)(void) { return place; }
float* OUT(blows)(void) { return hits; }
int OUT(count)(void) { return top; }
void OUT(start)(float g, float threshold) { if (open_) b3DestroyWorld(W); b3WorldDef d = b3DefaultWorldDef(); d.gravity = (b3Vec3){0, g, 0}; d.hitEventThreshold = threshold; W = b3CreateWorld(&d); open_ = 1; top = 0; for (int i = 0; i < MOST; i++) used[i] = 0; }
static int body(float x, float y, float z, float qx, float qy, float qz, float qw, int moving, int fast) {
  int i = 0; while (i < top && used[i]) i++; if (i == MOST) return -1; if (i == top) top++;
  b3BodyDef d = b3DefaultBodyDef(); d.type = moving ? b3_dynamicBody : b3_staticBody; d.position = (b3Pos){x, y, z}; d.rotation = (b3Quat){{qx, qy, qz}, qw}; d.isBullet = fast; d.userData = (void*)(intptr_t)(i + 1); B[i] = b3CreateBody(W, &d); used[i] = 1; return i; }
static b3ShapeDef shape(float density, float grip, float bounce) { b3ShapeDef s = b3DefaultShapeDef(); s.density = density; s.baseMaterial.friction = grip; s.baseMaterial.restitution = bounce; s.enableHitEvents = true; return s; }
#define PLACE float x, float y, float z, float qx, float qy, float qz, float qw, int moving, int fast, float density, float grip, float bounce
#define GO x, y, z, qx, qy, qz, qw, moving, fast
int OUT(box)(float hx, float hy, float hz, PLACE) { int i = body(GO); if (i < 0) return i; b3ShapeDef s = shape(density, grip, bounce); b3BoxHull h = b3MakeBoxHull(hx, hy, hz); b3CreateHullShape(B[i], &s, &h.base); return i; }
int OUT(ball)(float r, PLACE) { int i = body(GO); if (i < 0) return i; b3ShapeDef s = shape(density, grip, bounce); b3Sphere k = {{0, 0, 0}, r}; b3CreateSphereShape(B[i], &s, &k); return i; }
int OUT(hull)(int n, PLACE) { b3HullData* h = b3CreateHull((b3Vec3*)pts, n, 48); if (!h) return -2; int i = body(GO); if (i >= 0) { b3ShapeDef s = shape(density, grip, bounce); b3CreateHullShape(B[i], &s, h); } b3DestroyHull(h); return i; }
void OUT(take)(int i) { if (used[i]) { b3DestroyBody(B[i]); used[i] = 0; } }
void OUT(speed)(int i, float x, float y, float z, float a, float b, float c) { b3Body_SetAwake(B[i], true); b3Body_SetLinearVelocity(B[i], (b3Vec3){x, y, z}); b3Body_SetAngularVelocity(B[i], (b3Vec3){a, b, c}); }
void OUT(force)(int i, float x, float y, float z) { b3Body_ApplyForceToCenter(B[i], (b3Vec3){x, y, z}, true); }
void OUT(sleep)(int i, int awake) { b3Body_SetAwake(B[i], awake); }
float OUT(weight)(int i) { return b3Body_GetMass(B[i]); }
// one step; gives the number of blows harder than the threshold: a, b, speed, where, spare
int OUT(step)(float dt, int parts) {
  b3World_Step(W, dt, parts); b3ContactEvents e = b3World_GetContactEvents(W); int n = 0;
  for (int k = 0; k < e.hitCount && n < 512; k++) { b3ContactHitEvent* h = e.hitEvents + k; float* o = hits + 7 * n++; o[0] = (float)((intptr_t)b3Body_GetUserData(b3Shape_GetBody(h->shapeIdA)) - 1); o[1] = (float)((intptr_t)b3Body_GetUserData(b3Shape_GetBody(h->shapeIdB)) - 1); o[2] = h->approachSpeed; o[3] = h->point.x; o[4] = h->point.y; o[5] = h->point.z; }
  for (int i = 0; i < top; i++) if (used[i]) { b3WorldTransform t = b3Body_GetTransform(B[i]); float* o = place + 8 * i; o[0] = t.p.x; o[1] = t.p.y; o[2] = t.p.z; o[3] = t.q.v.x; o[4] = t.q.v.y; o[5] = t.q.v.z; o[6] = t.q.s; o[7] = b3Body_IsAwake(B[i]); }
  return n; }
