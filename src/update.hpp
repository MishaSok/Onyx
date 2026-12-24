#pragma once
// Keep local SDK paths out of release executables.
#define WINRT_NO_SOURCE_LOCATION
#include <winhttp.h>
#include <winrt/Windows.Data.Json.h>
#include <winrt/Windows.Foundation.Collections.h>
#include <thread>
#include <memory>
#include <array>
#pragma comment(lib,"winhttp")
#pragma comment(lib,"windowsapp")

namespace updates {
using Bytes = std::vector<BYTE>;
constexpr wchar_t version[] = L"1.0.1";
#ifdef ONYX_RU
constexpr wchar_t asset[] = L"Onyx-ru.exe";
#else
constexpr wchar_t asset[] = L"Onyx.exe";
#endif
constexpr UINT complete = WM_APP+17;
struct Release { S tag, digest; DWORD size=0; };
struct Result { Release release; Bytes image; bool download=false,ok=false; };
inline Release offer;
inline Bytes pending;
inline bool busy=false;
inline S status=L"idle";
inline bool parseVersion(const S& text,std::array<unsigned,3>& v) {
    size_t i=text.starts_with(L"v")?1:0;
    for(int k=0;k<3;k++){
        size_t start=i;unsigned n=0;
        while(i<text.size()&&text[i]>=L'0'&&text[i]<=L'9'){
            if(i-start>=6)return false;
            n=10*n+(text[i++]-L'0');
        }
        if(i==start||(i>start+1&&text[start]=='0'))return false;
        v[k]=n;
        if(k!=2&&(i==text.size()||text[i++]!=L'.'))return false;
    }
    return i==text.size();
}
inline bool newer(const S& tag){
    std::array<unsigned,3> remote{},local{};
    // This historical release predates the 1.x numbering and vault format.
    return tag!=L"v4.7.0" && tag!=L"4.7.0" && parseVersion(tag,remote) &&
        parseVersion(version,local) && remote>local;
}
struct Http {
    HINTERNET h;
    ~Http(){if(h)WinHttpCloseHandle(h);}
};
inline bool get(const wchar_t* host,const S& path,size_t limit,Bytes& bytes) {
    Http session{WinHttpOpen(L"Onyx/1.0.1",WINHTTP_ACCESS_TYPE_AUTOMATIC_PROXY,
        WINHTTP_NO_PROXY_NAME,WINHTTP_NO_PROXY_BYPASS,0)};
    if(!session.h)return false;
    WinHttpSetTimeouts(session.h,5000,8000,15000,30000);
    Http connection{WinHttpConnect(session.h,host,INTERNET_DEFAULT_HTTPS_PORT,0)};
    if(!connection.h)return false;
    Http request{WinHttpOpenRequest(connection.h,L"GET",path.c_str(),nullptr,
        WINHTTP_NO_REFERER,WINHTTP_DEFAULT_ACCEPT_TYPES,WINHTTP_FLAG_SECURE|WINHTTP_FLAG_REFRESH)};
    if(!request.h)return false;
    DWORD disable=WINHTTP_DISABLE_AUTHENTICATION|WINHTTP_DISABLE_COOKIES;
    DWORD redirects=WINHTTP_OPTION_REDIRECT_POLICY_DISALLOW_HTTPS_TO_HTTP;
    if(!WinHttpSetOption(request.h,WINHTTP_OPTION_DISABLE_FEATURE,&disable,sizeof(disable)) ||
       !WinHttpSetOption(request.h,WINHTTP_OPTION_REDIRECT_POLICY,&redirects,sizeof(redirects)) ||
       !WinHttpSendRequest(request.h,nullptr,0,nullptr,0,0,0)||!WinHttpReceiveResponse(request.h,nullptr))return false;
    DWORD statusCode=0,n=sizeof(statusCode);
    if(!WinHttpQueryHeaders(request.h,WINHTTP_QUERY_STATUS_CODE|WINHTTP_QUERY_FLAG_NUMBER,
        nullptr,&statusCode,&n,nullptr)||statusCode!=200)return false;
    BYTE buf[32768];
    bytes.clear();
    do{
        if(!WinHttpReadData(request.h,buf,sizeof(buf),&n)||bytes.size()+n>limit)return false;
        bytes.insert(bytes.end(),buf,buf+n);
    }while(n);
    return !bytes.empty();
}
inline S sha256(const Bytes& data){
    BYTE hash[32];BCRYPT_ALG_HANDLE alg{};
    if(!BCRYPT_SUCCESS(BCryptOpenAlgorithmProvider(&alg,BCRYPT_SHA256_ALGORITHM,nullptr,0)))return {};
    auto ok=BCryptHash(alg,nullptr,0,(PUCHAR)data.data(),ULONG(data.size()),hash,sizeof(hash));
    BCryptCloseAlgorithmProvider(alg,0);
    if(!BCRYPT_SUCCESS(ok))return {};
    S s=L"sha256:";constexpr wchar_t digits[]=L"0123456789abcdef";
    for(BYTE x:hash){s+=digits[x>>4];s+=digits[x&15];}
    return s;
}
inline bool metadata(const Bytes& bytes,Release& release){
    using winrt::Windows::Data::Json::JsonObject;
    auto obj=JsonObject::Parse(winrt::to_hstring(std::string(bytes.begin(),bytes.end())));
    if(obj.GetNamedBoolean(L"draft")||obj.GetNamedBoolean(L"prerelease"))return false;
    release={};release.tag=obj.GetNamedString(L"tag_name").c_str();
    std::array<unsigned,3> parsed{};
    if(!parseVersion(release.tag,parsed))return false;
    if(!newer(release.tag))return true;
    for(auto const& entry:obj.GetNamedArray(L"assets")){
        auto item=entry.GetObject();
        if(item.GetNamedString(L"name")!=asset)continue;
        release.digest=item.GetNamedString(L"digest").c_str();
        double size=item.GetNamedNumber(L"size");
        if(size<4096||size>64*1024*1024||size!=floor(size))return false;
        release.size=DWORD(size);
        return release.digest.size()==71&&release.digest.starts_with(L"sha256:")&&
            release.digest.find_first_not_of(L"0123456789abcdef",7)==S::npos;
    }
    return false;
}
inline bool verify(const Release& release,const Bytes& data){
    return newer(release.tag)&&data.size()==release.size&&data.size()>=4096&&
        data[0]=='M'&&data[1]=='Z'&&!release.digest.empty()&&sha256(data)==release.digest;
}
inline bool download(const Release& release,Bytes& data){
    if(!newer(release.tag))return false;
    const S url=L"/MishaSok/Onyx/releases/download/"+release.tag+L"/"+asset;
    return get(L"github.com",url,release.size,data)&&verify(release,data);
}
inline bool check(Release& release){
    Bytes bytes;
    return get(L"api.github.com",L"/repos/MishaSok/Onyx/releases/latest",2*1024*1024,bytes)&&metadata(bytes,release);
}
inline void start(HWND window,bool install){
    if(busy||!pending.empty()||(install&&!newer(offer.tag)))return;
    busy=true;status=install?L"downloading":L"checking";
    std::thread([window,install,release=offer](){
        auto r=std::make_unique<Result>();r->download=install;r->release=release;
        try{
            winrt::init_apartment(winrt::apartment_type::multi_threaded);
            r->ok=install?download(release,r->image):check(r->release);
            winrt::uninit_apartment();
        }catch(...){r->ok=false;}
        if(PostMessage(window,complete,0,LPARAM(r.get())))r.release();
    }).detach();
}
inline void finish(Result* result){
    std::unique_ptr<Result> r(result);
    busy=false;
    if(!r->ok){status=r->download?L"downloadError":L"checkError";return;}
    offer=r->release;
    if(r->download){pending=std::move(r->image);status=L"prepared";}
    else status=newer(offer.tag)?L"available":L"current";
}
// Stage next to the executable, independent of the per-user database directory.
inline bool install(){
    if(!verify(offer,pending))return false;
    wchar_t file[32768];
    DWORD length=GetModuleFileName(nullptr,file,32768);
    if(!length||length==32768)return false;
    S exe(file,length),base=exe+L"."+std::to_wstring(GetTickCount64());
    S temp=base+L".partial",previous=base+L".previous";
    HANDLE h=CreateFile(temp.c_str(),GENERIC_WRITE,0,nullptr,CREATE_NEW,FILE_ATTRIBUTE_NORMAL,nullptr);
    if(h==INVALID_HANDLE_VALUE)return false;
    DWORD n=0;
    bool ok=WriteFile(h,pending.data(),DWORD(pending.size()),&n,nullptr)&&n==pending.size()&&FlushFileBuffers(h);
    CloseHandle(h);
    Bytes bytes;
    if(!ok||!vault::read(temp,bytes)||!verify(offer,bytes)||!MoveFileEx(exe.c_str(),previous.c_str(),MOVEFILE_WRITE_THROUGH)){
        DeleteFile(temp.c_str());return false;
    }
    if(!MoveFileEx(temp.c_str(),exe.c_str(),MOVEFILE_WRITE_THROUGH)){
        MoveFileEx(previous.c_str(),exe.c_str(),MOVEFILE_WRITE_THROUGH);DeleteFile(temp.c_str());return false;
    }
    S cmd=L"\""+exe+L"\" --after-update";
    STARTUPINFO si{sizeof(si)};PROCESS_INFORMATION pi{};
    if(!CreateProcess(exe.c_str(),cmd.data(),nullptr,nullptr,FALSE,0,nullptr,nullptr,&si,&pi)){
        MoveFileEx(previous.c_str(),exe.c_str(),MOVEFILE_REPLACE_EXISTING|MOVEFILE_WRITE_THROUGH);
        return false;
    }
    CloseHandle(pi.hThread);CloseHandle(pi.hProcess);
    return true;
}
}
