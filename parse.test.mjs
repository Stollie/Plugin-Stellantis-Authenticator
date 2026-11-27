import { test } from "node:test";
import assert from "node:assert/strict";
import { CALLBACK_PATH, extractCode, extractState, handoff } from "./parse.js";

const CODE = "aB3-dE_f.g~H%2Bij";

test("each brand scheme yields the raw code", () => {
  for (const s of ["mymap", "mymacsdk", "mymdssdk", "mymopsdk", "mymvxsdk"]) {
    assert.equal(extractCode(`${s}://oauth2redirect/nl?code=${CODE}&scope=openid%20profile`), CODE);
  }
});

test("code is found after other params", () => {
  assert.equal(extractCode(`mymap://oauth2redirect/fr?scope=openid&code=${CODE}&iss=x`), CODE);
});

test("anything else is rejected", () => {
  for (const url of [
    `https://idpcvs.peugeot.com/oauth2redirect/nl?code=${CODE}`, // wrong scheme
    `evil://oauth2redirect/nl?code=${CODE}`,                      // unknown scheme
    `mymap://other/nl?code=${CODE}`,                              // wrong path
    `mymap://oauth2redirect/nl?scope=openid`,                     // no code
    `mymap://oauth2redirect/nl?error=access_denied`,
    `mymap://oauth2redirect/nl?code=<script>alert(1)</script>`,   // bad chars
    `mymap://oauth2redirect/nl?code=short`,                       // too short
    `mymap://oauth2redirect/nl?xcode=${CODE}`,
    "",
    undefined,
  ]) {
    assert.equal(extractCode(url), null, String(url));
  }
});

// A state as Home Assistant makes it: a JWT whose payload names the callback.
// The signature is not checked here (Home Assistant does that), so any will do.
const b64url = (s) => Buffer.from(s).toString("base64url");
const jwt = (payload) => `${b64url('{"alg":"HS256","typ":"JWT"}')}.${b64url(JSON.stringify(payload))}.c2lnbmF0dXJl`;
const STATE = jwt({ flow_id: "abc", redirect: "http://192.168.1.10:8123" + CALLBACK_PATH, exp: 9999999999 });
const redirectWith = (state) => `mymap://oauth2redirect/nl?code=${CODE}&scope=openid&state=${state}`;

test("state is extracted", () => {
  assert.equal(extractState(redirectWith(STATE)), STATE);
  assert.equal(extractState(`mymap://oauth2redirect/nl?code=${CODE}`), null);
  assert.equal(extractState(redirectWith("not-a-jwt")), null);
});

test("handoff sends the code and state to the Home Assistant callback", () => {
  const target = handoff(redirectWith(STATE));
  assert.equal(target.origin, "http://192.168.1.10:8123");
  const url = new URL(target.url);
  assert.equal(url.origin + url.pathname, "http://192.168.1.10:8123" + CALLBACK_PATH);
  assert.equal(url.searchParams.get("code"), CODE);
  assert.equal(url.searchParams.get("state"), STATE);
});

test("handoff works for an https address", () => {
  const state = jwt({ redirect: "https://ha.example.nl" + CALLBACK_PATH });
  assert.equal(handoff(redirectWith(state)).origin, "https://ha.example.nl");
});

test("no handoff for manual mode or a state that names anything else", () => {
  assert.equal(handoff(`mymap://oauth2redirect/nl?code=${CODE}`), null); // manual mode: no state
  for (const redirect of [
    "javascript:alert(1)",                                      // not http(s)
    "file:///etc/passwd",
    "https://evil.example/other/path",                          // wrong path
    "https://evil.example" + CALLBACK_PATH + "?x=1",            // extra query
    "https://evil.example" + CALLBACK_PATH + "#x",              // fragment
    "https://user:pass@evil.example" + CALLBACK_PATH,           // credentials
    "not a url",
  ]) {
    assert.equal(handoff(redirectWith(jwt({ redirect }))), null, redirect);
  }
  assert.equal(handoff(redirectWith(jwt({ flow_id: "abc" }))), null);   // no redirect
  assert.equal(handoff(redirectWith(jwt({ redirect: 42 }))), null);     // not a string
  assert.equal(handoff(redirectWith(`${b64url("x")}.${b64url("not json")}.sig`)), null);
});
