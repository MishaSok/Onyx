#pragma once
#include <bcrypt.h>
#include <array>
#pragma comment(lib,"bcrypt")

// The password-derived entropy is never serialized. Windows DPAPI also binds
// this vault to the Windows profile that created it.
namespace vault {
using Bytes = std::vector<BYTE>;
using Salt = std::array<BYTE, 32>;
constexpr BYTE magic[] = {'O','N','Y','X',4,0,0,0};
constexpr size_t header = sizeof(magic) + sizeof(Salt);
constexpr ULONGLONG iterations = 600000;
struct Session {
    Salt salt{}, key{};
    bool open = false;
    void clear() {
        SecureZeroMemory(key.data(), key.size());
        open = false;
    }
    ~Session() { clear(); }
    bool derive(const S& password) {
        clear();
        if(password.empty() || password.size() > 1024) return false;
        BCRYPT_ALG_HANDLE alg{};
        if(!BCRYPT_SUCCESS(BCryptOpenAlgorithmProvider(&alg, BCRYPT_SHA256_ALGORITHM,
                nullptr, BCRYPT_ALG_HANDLE_HMAC_FLAG))) return false;
        auto status = BCryptDeriveKeyPBKDF2(alg, (PUCHAR)password.data(),
            ULONG(password.size()*sizeof(wchar_t)), salt.data(), ULONG(salt.size()),
            iterations, key.data(), ULONG(key.size()), 0);
        BCryptCloseAlgorithmProvider(alg, 0);
        if(!BCRYPT_SUCCESS(status)) { clear(); return false; }
        open = true;
        return true;
    }
    DATA_BLOB entropy() { return {DWORD(key.size()), key.data()}; }
};
inline Session session;
inline void wipe(S& text) {
    if(!text.empty()) SecureZeroMemory(text.data(), text.size()*sizeof(wchar_t));
    text.clear();
}
inline bool protectedFile(const Bytes& data) {
    return data.size() > header && !memcmp(data.data(),magic,sizeof(magic));
}
inline bool read(const S& file, Bytes& data) {
    std::ifstream f(std::filesystem::path(file),std::ios::binary|std::ios::ate);
    auto n=f.tellg();
    if(n<=0 || n>512*1024*1024) return false;
    data.resize(size_t(n)); f.seekg(0);
    return bool(f.read((char*)data.data(),data.size()));
}
inline bool decrypt(Session& s, const Bytes& data, S& text) {
    if(!s.open || !protectedFile(data) ||
        memcmp(s.salt.data(),data.data()+sizeof(magic),s.salt.size())) return false;
    DATA_BLOB in{DWORD(data.size()-header),(BYTE*)data.data()+header},out{},extra=s.entropy();
    if(!CryptUnprotectData(&in,nullptr,&extra,nullptr,nullptr,CRYPTPROTECT_UI_FORBIDDEN,&out)) return false;
    if(out.cbData%2==0) text.assign((wchar_t*)out.pbData,out.cbData/2);
    SecureZeroMemory(out.pbData,out.cbData);
    LocalFree(out.pbData);
    return text.starts_with(L"{\"items\":[");
}
inline bool unlock(const S& file,const S& password,S& text) {
    session.clear();
    Bytes data;
    if(!read(file,data)||!protectedFile(data)) return false;
    memcpy(session.salt.data(),data.data()+sizeof(magic),session.salt.size());
    if(!session.derive(password)||!decrypt(session,data,text)) {
        session.clear();wipe(text);return false;
    }
    return true;
}
inline bool write(const S& file, const S& text, bool initial=false, bool migrate=false) {
    if(!session.open || !text.starts_with(L"{\"items\":[") || text.size()>200000000) return false;
    DATA_BLOB in{DWORD(text.size()*2),(BYTE*)text.data()},out{},extra=session.entropy();
    if(!CryptProtectData(&in,L"Onyx",&extra,nullptr,nullptr,CRYPTPROTECT_UI_FORBIDDEN,&out)) return false;
    const S tmp=file+L".tmp-"+std::to_wstring(GetCurrentProcessId())+L"-"+std::to_wstring(GetTickCount64());
    HANDLE h=CreateFile(tmp.c_str(),GENERIC_WRITE,0,nullptr,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr);
    auto put=[&](const BYTE* p,DWORD n) {
        DWORD wrote=0;return WriteFile(h,p,n,&wrote,nullptr)&&wrote==n;
    };
    bool ok=h!=INVALID_HANDLE_VALUE && put(magic,sizeof(magic)) &&
        put(session.salt.data(),DWORD(session.salt.size())) &&
        put(out.pbData,out.cbData)&&FlushFileBuffers(h);
    LocalFree(out.pbData);
    if(h==INVALID_HANDLE_VALUE)return false;
    CloseHandle(h);
    if(ok&&initial) {
        Bytes check;S decoded;
        ok=read(tmp,check)&&decrypt(session,check,decoded)&&decoded==text;
        wipe(decoded);
        if(ok&&migrate) {
            S bak=file+L".migration-"+std::to_wstring(GetTickCount64())+L".bak";
            ok=CopyFile(tmp.c_str(),bak.c_str(),TRUE);
        }
    }
    DWORD flags=MOVEFILE_WRITE_THROUGH;
    if(!initial||migrate) flags|=MOVEFILE_REPLACE_EXISTING;
    if(ok)ok=MoveFileEx(tmp.c_str(),file.c_str(),flags)!=FALSE;
    if(!ok)DeleteFile(tmp.c_str());
    return ok;
}
inline bool create(const S& file,const S& password,const S& text,bool migrate) {
    if(password.size()<12 || !BCRYPT_SUCCESS(BCryptGenRandom(nullptr,session.salt.data(),
        ULONG(session.salt.size()),BCRYPT_USE_SYSTEM_PREFERRED_RNG)) ||
        !session.derive(password)||!write(file,text,true,migrate)) {
        session.clear();return false;
    }
    return true;
}
}
