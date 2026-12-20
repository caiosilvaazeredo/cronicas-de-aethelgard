// Ponte mínima com o Steamworks SDK (1.65), em Node-API: funciona no Electron sem recompilar por
// versão. Só o que o jogo usa: iniciar, callbacks, nome, conquistas, Steam Cloud, Rich Presence.
// O SDK não vem no repositório (licença da Valve): build.cjs compila com o SDK que você baixou.
#include <node_api.h>
#include <steam/steam_api.h>
#include <cstdlib>
#include <string>
#include <vector>

static bool g_ready = false;

static napi_value Str(napi_env env, const char* s) {
  napi_value v;
  napi_create_string_utf8(env, s ? s : "", NAPI_AUTO_LENGTH, &v);
  return v;
}
static napi_value Bool(napi_env env, bool b) {
  napi_value v;
  napi_get_boolean(env, b, &v);
  return v;
}
static std::string ArgStr(napi_env env, napi_value v) {
  size_t n = 0;
  if (napi_get_value_string_utf8(env, v, nullptr, 0, &n) != napi_ok) return std::string();
  std::string s(n, '\0');
  napi_get_value_string_utf8(env, v, &s[0], n + 1, &n);
  return s;
}
static bool Args(napi_env env, napi_callback_info info, size_t want, napi_value* out) {
  size_t argc = want;
  napi_get_cb_info(env, info, &argc, out, nullptr, nullptr);
  return argc >= want;
}
static napi_value Throw(napi_env env, const char* msg) {
  napi_throw_error(env, nullptr, msg);
  return nullptr;
}

// init(appId): true ou lança o erro da Steam (Steam fechada, app sem licença...).
static napi_value Init(napi_env env, napi_callback_info info) {
  napi_value a[1];
  if (Args(env, info, 1, a)) {
    uint32_t id = 0;
    if (napi_get_value_uint32(env, a[0], &id) == napi_ok && id) {
      std::string s = std::to_string(id);
#ifdef _WIN32
      _putenv_s("SteamAppId", s.c_str());
      _putenv_s("SteamGameId", s.c_str());
#else
      setenv("SteamAppId", s.c_str(), 1);
      setenv("SteamGameId", s.c_str(), 1);
#endif
    }
  }
  SteamErrMsg err;
  if (SteamAPI_InitEx(&err) != k_ESteamAPIInitResult_OK) return Throw(env, err);
  g_ready = true;
  return Bool(env, true);
}

static napi_value RunCallbacks(napi_env env, napi_callback_info) {
  if (g_ready) SteamAPI_RunCallbacks();
  return nullptr;
}

static napi_value Shutdown(napi_env env, napi_callback_info) {
  if (g_ready) SteamAPI_Shutdown();
  g_ready = false;
  return nullptr;
}

static napi_value PersonaName(napi_env env, napi_callback_info) {
  return Str(env, g_ready && SteamFriends() ? SteamFriends()->GetPersonaName() : "");
}

// Conquistas: ativa (e grava) pelo nome de API; isAchieved consulta.
static napi_value Activate(napi_env env, napi_callback_info info) {
  napi_value a[1];
  if (!g_ready || !Args(env, info, 1, a) || !SteamUserStats()) return Bool(env, false);
  std::string api = ArgStr(env, a[0]);
  bool ok = SteamUserStats()->SetAchievement(api.c_str());
  if (ok) SteamUserStats()->StoreStats();
  return Bool(env, ok);
}
static napi_value IsAchieved(napi_env env, napi_callback_info info) {
  napi_value a[1];
  bool got = false;
  if (g_ready && Args(env, info, 1, a) && SteamUserStats()) SteamUserStats()->GetAchievement(ArgStr(env, a[0]).c_str(), &got);
  return Bool(env, got);
}

// Steam Cloud (ISteamRemoteStorage): arquivos de texto pequenos.
static napi_value CloudEnabled(napi_env env, napi_callback_info) {
  ISteamRemoteStorage* rs = g_ready ? SteamRemoteStorage() : nullptr;
  return Bool(env, rs && rs->IsCloudEnabledForAccount() && rs->IsCloudEnabledForApp());
}
static napi_value CloudExists(napi_env env, napi_callback_info info) {
  napi_value a[1];
  ISteamRemoteStorage* rs = g_ready ? SteamRemoteStorage() : nullptr;
  return Bool(env, rs && Args(env, info, 1, a) && rs->FileExists(ArgStr(env, a[0]).c_str()));
}
static napi_value CloudRead(napi_env env, napi_callback_info info) {
  napi_value a[1];
  ISteamRemoteStorage* rs = g_ready ? SteamRemoteStorage() : nullptr;
  if (!rs || !Args(env, info, 1, a)) return Str(env, "");
  std::string name = ArgStr(env, a[0]);
  int32 n = rs->GetFileSize(name.c_str());
  if (n <= 0) return Str(env, "");
  std::vector<char> buf(n + 1, 0);
  int32 got = rs->FileRead(name.c_str(), buf.data(), n);
  napi_value v;
  napi_create_string_utf8(env, buf.data(), got > 0 ? got : 0, &v);
  return v;
}
static napi_value CloudWrite(napi_env env, napi_callback_info info) {
  napi_value a[2];
  ISteamRemoteStorage* rs = g_ready ? SteamRemoteStorage() : nullptr;
  if (!rs || !Args(env, info, 2, a)) return Bool(env, false);
  std::string name = ArgStr(env, a[0]);
  std::string data = ArgStr(env, a[1]);
  return Bool(env, rs->FileWrite(name.c_str(), data.data(), (int32)data.size()));
}

// Rich Presence: setRichPresence(chave, valor | null).
static napi_value RichPresence(napi_env env, napi_callback_info info) {
  napi_value a[2];
  size_t argc = 2;
  napi_get_cb_info(env, info, &argc, a, nullptr, nullptr);
  if (!g_ready || argc < 1 || !SteamFriends()) return Bool(env, false);
  std::string key = ArgStr(env, a[0]);
  napi_valuetype t = napi_undefined;
  if (argc >= 2) napi_typeof(env, a[1], &t);
  std::string val = t == napi_string ? ArgStr(env, a[1]) : std::string();
  return Bool(env, SteamFriends()->SetRichPresence(key.c_str(), t == napi_string ? val.c_str() : nullptr));
}

static napi_value Ready(napi_env env, napi_callback_info) { return Bool(env, g_ready); }

static napi_value InitModule(napi_env env, napi_value exports) {
  const napi_property_descriptor props[] = {
      {"init", nullptr, Init, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"runCallbacks", nullptr, RunCallbacks, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"shutdown", nullptr, Shutdown, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"ready", nullptr, Ready, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"personaName", nullptr, PersonaName, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"activateAchievement", nullptr, Activate, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"isAchieved", nullptr, IsAchieved, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"cloudEnabled", nullptr, CloudEnabled, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"cloudExists", nullptr, CloudExists, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"cloudRead", nullptr, CloudRead, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"cloudWrite", nullptr, CloudWrite, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
      {"setRichPresence", nullptr, RichPresence, nullptr, nullptr, nullptr, napi_enumerable, nullptr},
  };
  napi_define_properties(env, exports, sizeof(props) / sizeof(props[0]), props);
  return exports;
}

NAPI_MODULE(NODE_GYP_MODULE_NAME, InitModule)
