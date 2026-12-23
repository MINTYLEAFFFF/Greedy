/*
 * luau_loader.cpp - DLL that gets injected into RobloxPlayerBeta.exe
 * Executes Luau code directly in the target process memory.
 * 
 * Build: cl.exe /LD luau_loader.cpp luau.lib /OUT:luau_loader.dll
 *        Requires Luau headers and library from https://github.com/Roblox/luau
 */

#include <windows.h>
#include <string>
#include <vector>

// Minimal Luau API declarations (you need luau.h and luau.lib from Roblox/luau repo)
extern "C" {
    typedef struct lua_State lua_State;

    lua_State* luaL_newstate(void);
    void luaL_openlibs(lua_State* L);
    int luaL_loadstring(lua_State* L, const char* s);
    int lua_pcall(lua_State* L, int nargs, int nresults, int errfunc);
    const char* lua_tostring(lua_State* L, int index);
    void lua_pop(lua_State* L, int n);
    void lua_close(lua_State* L);
}

// Execute Luau code in the injected process
extern "C" __declspec(dllexport) void ExecuteLuau(const char* code) {
    lua_State* L = luaL_newstate();
    if (!L) {
        OutputDebugStringA("Luau: Failed to create Lua state\n");
        return;
    }

    luaL_openlibs(L);

    if (luaL_loadstring(L, code) != 0) {
        const char* err = lua_tostring(L, -1);
        if (err) {
            OutputDebugStringA("Luau: Load error: ");
            OutputDebugStringA(err);
            OutputDebugStringA("\n");
        }
        lua_pop(L, 1);
        lua_close(L);
        return;
    }

    if (lua_pcall(L, 0, 0, 0) != 0) {
        const char* err = lua_tostring(L, -1);
        if (err) {
            OutputDebugStringA("Luau: Execution error: ");
            OutputDebugStringA(err);
            OutputDebugStringA("\n");
        }
        lua_pop(L, 1);
    }

    lua_close(L);
}

// DLL entry point
BOOL APIENTRY DllMain(HMODULE hModule, DWORD ul_reason_for_call, LPVOID lpReserved) {
    switch (ul_reason_for_call) {
        case DLL_PROCESS_ATTACH:
            DisableThreadLibraryCalls(hModule);
            break;
        case DLL_THREAD_ATTACH:
        case DLL_THREAD_DETACH:
        case DLL_PROCESS_DETACH:
            break;
    }
    return TRUE;
}