#define UNICODE
#define _UNICODE
#define NOMINMAX
#include <windows.h>
#include <commctrl.h>
#include <shlobj.h>
#include <windowsx.h>
#include <string>
#include <vector>
#include <algorithm>
#include <cmath>
#include <filesystem>
#include <fstream>
#pragma comment(lib,"comctl32")
#pragma comment(lib,"crypt32")
#pragma comment(lib,"shell32")
#pragma comment(lib,"user32")
#pragma comment(lib,"gdi32")
#pragma comment(linker,"/manifestdependency:\"type='win32' name='Microsoft.Windows.Common-Controls' version='6.0.0.0' processorArchitecture='*' publicKeyToken='6595b64144ccf1df' language='*'\"")
#include <wrl.h>
#include <WebView2.h>
#include <shlwapi.h>
#pragma comment(lib,"ole32")
#pragma comment(lib,"shlwapi")
#pragma comment(lib,"version")
using S=std::wstring;
#include "vault.hpp"
#include "update.hpp"
using namespace Microsoft::WRL;
using namespace std;


#include <dwmapi.h>
#pragma comment(lib,"gdiplus")
#pragma comment(lib,"dwmapi")
struct Note{S title,body;};
bool legacy=false;
struct Account {S name,user,pass,note; int x,y; vector<int> links;vector<Note> notes;};
vector<Account> db;
S path;
S json;
bool readLegacy(){
 ifstream f(filesystem::path(path),ios::binary|ios::ate);
 auto len=f.tellg();if(len<=0||len>512*1024*1024)return false;
 vector<BYTE>b((size_t)len);f.seekg(0);if(!f.read((char*)b.data(),b.size()))return false;
 DATA_BLOB in{DWORD(b.size()),b.data()},out{};
 if(!CryptUnprotectData(&in,nullptr,nullptr,nullptr,nullptr,CRYPTPROTECT_UI_FORBIDDEN,&out))return false;
 bool ok=false;
 try{
 wchar_t* p=(wchar_t*)out.pbData;size_t left=out.cbData/2;
 auto take=[&](size_t k){if(k>left)throw 1;left-=k;p+=k;return p-k;};
 auto get=[&](){int v;memcpy(&v,take(2),4);return v;};
 S ver(take(6),6);if(ver==L"Orbit3"){json.assign(p,left);left=0;ok=true;}else{legacy=ver==L"Orbit1";if(!legacy&&ver!=L"Orbit2")throw 1;
 int n=get();if(n<0||n>100000)throw 1;
 for(int i=0;i<n;i++){
 Account a{};
 for(auto s:{&a.name,&a.user,&a.pass,&a.note}){int k=get();s->assign(take(k),k);}
 a.x=get();a.y=get();int m=get();if(m<0||m>n)throw 1;
 while(m--){int j=get();if(j<0||j>=n)throw 1;a.links.push_back(j);}
 if(legacy){if(!a.note.empty())a.notes.push_back({L"[[Note]]",a.note});}
 else{int count=get();if(count<0||count>100000)throw 1;while(count--){Note item;for(auto s:{&item.title,&item.body}){int k=get();s->assign(take(k),k);}a.notes.push_back(move(item));}}
 db.push_back(move(a));
 }
 ok=!left;}
 }catch(...){}
 SecureZeroMemory(out.pbData,out.cbData);LocalFree(out.pbData);return ok;
}

S quote(const S&s){
 S r=L"\"";for(wchar_t c:s){if(c<32||c=='"'||c=='\\'){wchar_t a[8];swprintf_s(a,L"\\u%04x",c);r+=a;}else r+=c;}return r+L"\"";
}
S dataJSON(){

 if(json.size())return json;
 S r=L"{\"items\":[";
 int id=0;
 for(auto&a:db){
 if(id)r+=L",";
 r+=L"{\"id\":"+to_wstring(id++)+L",\"name\":"+quote(a.name)+L",\"user\":"+quote(a.user)+L",\"pass\":"+quote(a.pass)+L",\"x\":"+to_wstring(a.x)+L",\"y\":"+to_wstring(a.y)+L",\"links\":[";
 bool first=true;for(int j:a.links){if(!first)r+=L",";first=false;r+=to_wstring(j);}
 r+=L"],\"notes\":[";first=true;
 for(auto&n:a.notes){if(!first)r+=L",";first=false;r+=L"{\"title\":"+quote(n.title)+L",\"body\":"+quote(n.body)+L"}";}
 r+=L"]}";
 }
 return r+L"]}";
}
HWND win;
ComPtr<ICoreWebView2Controller> controller;
ComPtr<ICoreWebView2> web;
bool previewTable=false,demo=false,ready=false,failed=false;
void sizeView(){RECT r;GetClientRect(win,&r);if(controller)controller->put_Bounds(r);}
void fail(){MessageBox(win,L"[[Could not start the interface. Check]] Microsoft Edge WebView2 Runtime.",L"Onyx",MB_ICONERROR);PostQuitMessage(4);}
void color(bool light){BOOL d=!light;DwmSetWindowAttribute(win,20,&d,sizeof(d));}
#include "page.inc"
// Vault access is authorized by the native host, never by a UI preference.
enum class Gate { Create, Migrate, Unlock, Broken };
Gate gate=Gate::Broken;
bool handoff=false;
ULONGLONG activity=0;
unsigned timeoutMinutes=5;

void sendUI(const S& message){if(web&&ready)web->PostWebMessageAsString(message.c_str());}
void notifyVersion(){sendUI(L"version:"+S(updates::version)+L":"+updates::status+L":"+updates::offer.tag);}
void chooseGate(){
 gate=Gate::Broken;
 if(GetFileAttributes(path.c_str())==INVALID_FILE_ATTRIBUTES){
    if(GetLastError()==ERROR_FILE_NOT_FOUND)gate=Gate::Create;
    return;
 }
 ifstream f(filesystem::path(path),ios::binary);
 BYTE prefix[8]={};
 if(!f.read((char*)prefix,sizeof(prefix)))return;
 if(!memcmp(prefix,vault::magic,sizeof(prefix)))gate=Gate::Unlock;
 else if(!memcmp(prefix,"\1\0\0\0",4))gate=Gate::Migrate;
}
void prompt(){
 sendUI(gate==Gate::Create?L"gate:create":gate==Gate::Migrate?L"gate:migrate":
        gate==Gate::Unlock?L"gate:unlock":L"gate:broken");
}
bool validPayload(const S& text){
 try{
   if(!text.starts_with(L"{\"items\":["))return false;
   auto obj=winrt::Windows::Data::Json::JsonObject::Parse(text);
   auto items=obj.GetNamedArray(L"items");
   for(auto const& item:items){
      auto record=item.GetObject();
      record.GetNamedString(L"name");record.GetNamedArray(L"links");record.GetNamedArray(L"notes");
   }
   return true;
 }catch(...){return false;}
}
void eraseLegacy(){
 vault::wipe(json);
 for(auto& a:db){
    vault::wipe(a.name);vault::wipe(a.user);vault::wipe(a.pass);vault::wipe(a.note);
    for(auto& n:a.notes){vault::wipe(n.title);vault::wipe(n.body);}
 }
 db.clear();legacy=false;
}
bool authenticate(const S& password,S& payload){
 if(gate==Gate::Unlock)return vault::unlock(path,password,payload);
 if(gate==Gate::Broken)return false;
 const bool migrate=gate==Gate::Migrate;
 if(migrate){
   eraseLegacy();
   if(!readLegacy()){eraseLegacy();return false;}
   payload=dataJSON();eraseLegacy();
 }else payload=L"{\"items\":[],\"welcome\":true}";
 if(!validPayload(payload)||!vault::create(path,password,payload,migrate))return false;
 gate=Gate::Unlock;return true;
}
void authMessage(S& msg){
 S payload,secret(msg,5);
 vault::wipe(msg);
 bool ok=authenticate(secret,payload);
 vault::wipe(secret);
 if(!ok||!validPayload(payload)){
    vault::session.clear();vault::wipe(payload);sendUI(L"auth:failed");return;
 }
 activity=GetTickCount64();handoff=false;
 if(failed)sendUI(L"auth:resume");else sendUI(payload);
 vault::wipe(payload);
 notifyVersion();
}
namespace transfer {
constexpr UINT picker=WM_APP+24;
S file;
bool exporting=false;
vault::Secret pending;
void reset(){file.clear();vault::wipe(pending.text);}
void pick(bool save){
 if(!ready||handoff||!vault::session.open)return;
 reset();
 ComPtr<IFileDialog> dlg;
 if(FAILED(CoCreateInstance(save?CLSID_FileSaveDialog:CLSID_FileOpenDialog,nullptr,
      CLSCTX_INPROC_SERVER,IID_PPV_ARGS(&dlg)))){sendUI(L"vault:error");return;}
 COMDLG_FILTERSPEC types[]={{L"Onyx (*.onyx)",L"*.onyx"}};
 dlg->SetFileTypes(1,types);dlg->SetDefaultExtension(L"onyx");
 dlg->SetOptions(FOS_FORCEFILESYSTEM|FOS_DONTADDTORECENT|FOS_PATHMUSTEXIST|FOS_NOCHANGEDIR|
                 (save?FOS_NOREADONLYRETURN:FOS_FILEMUSTEXIST));
 if(save){
    SYSTEMTIME t;GetLocalTime(&t);
    wchar_t name[80];
    swprintf_s(name,L"Onyx-%04u-%02u-%02u-%02u%02u%02u.onyx",t.wYear,t.wMonth,t.wDay,t.wHour,t.wMinute,t.wSecond);
    dlg->SetFileName(name);
 }
 auto hr=dlg->Show(win);
 if(!ready||handoff||!vault::session.open)return;
 if(hr==HRESULT_FROM_WIN32(ERROR_CANCELLED)){sendUI(L"vault:cancel");return;}
 ComPtr<IShellItem> item;
 PWSTR name=nullptr;
 if(FAILED(hr)||FAILED(dlg->GetResult(&item))||FAILED(item->GetDisplayName(SIGDN_FILESYSPATH,&name))){
    sendUI(L"vault:error");return;
 }
 file=name;CoTaskMemFree(name);
 if(save&&GetFileAttributes(file.c_str())!=INVALID_FILE_ATTRIBUTES){reset();sendUI(L"vault:exists");return;}
 exporting=save;
 sendUI(save?L"vault:export":L"vault:import");
}
void action(S& msg){
 if(msg==L"vault:cancel"){reset();return;}
 if(handoff||failed||GetTickCount64()-activity>=timeoutMinutes*60000ULL){
    reset();sendUI(L"vault:error");return;
 }
 if(msg==L"vault:open"||msg==L"vault:save"){
    PostMessage(win,picker,msg==L"vault:save",0);return;
 }
 if(msg==L"vault:commit"){
    bool ok=!pending.text.empty()&&vault::restore(path,pending.text);
    reset();
    if(!ok){sendUI(L"vault:error");return;}
    vault::session.clear();ready=false;
    if(FAILED(web->NavigateToString(page)))PostMessage(win,WM_APP+20,0,0);
    return;
 }
 vault::wipe(pending.text);
 auto first=msg.find(L'\n'),second=msg.find(L'\n',first+1);
 if(first==S::npos||second==S::npos)return;
 S op=msg.substr(0,first);
 vault::Secret current{msg.substr(first+1,second-first-1)},secret{msg.substr(second+1)},data;
 vault::wipe(msg);
 if(!vault::verify(path,current.text,data.text)){sendUI(L"vault:wrong");return;}
 if(op==L"vault:rotate"&&secret.text!=current.text&&vault::rotate(path,secret.text,data.text)){
    reset();sendUI(L"vault:changed");return;
 }
 if(op==L"vault:export"&&exporting&&!file.empty()&&vault::backup::save(file,secret.text,data.text)){
    reset();sendUI(L"vault:created");return;
 }
 if(op==L"vault:import"&&!exporting&&!file.empty()){
    if(!vault::backup::load(file,secret.text,pending.text)||!validPayload(pending.text)){
        vault::wipe(pending.text);sendUI(L"vault:invalid");return;
    }
    S message=L"preview:"+pending.text;
    sendUI(message);vault::wipe(message);return;
 }
 sendUI(L"vault:error");
}
}
void handleMessage(S& msg){
 if(msg==L"ready"&&!ready){
    ready=true;
    if(demo)sendUI(previewTable?L"demo-table":L"demo");
    else{prompt();notifyVersion();}
    return;
 }
 if(!ready)return;
 if(msg==L"exit"&&!failed){PostMessage(win,WM_APP+20,0,0);return;}
 if(msg==L"light"||msg==L"dark"){color(msg==L"light");return;}
 if(demo){if(msg==L"shot")SetTimer(win,1,1000,nullptr);return;}
 if(!vault::session.open){
    if(msg.starts_with(L"auth:"))authMessage(msg);
    return;
 }
 if(msg.starts_with(L"vault:")){
    try{transfer::action(msg);}catch(...){transfer::reset();sendUI(L"vault:error");}
    return;
 }
 if(msg==L"activity"&&!handoff){
    // After suspend, do not let the first input reset an expired idle timer.
    if(GetTickCount64()-activity>=timeoutMinutes*60000ULL){
       handoff=true;sendUI(L"idle");
    }else activity=GetTickCount64();
 }
 else if(msg.starts_with(L"timeout:")){
    for(unsigned m:{1u,2u,5u,10u,15u,30u,60u})
        if(msg==L"timeout:"+to_wstring(m))timeoutMinutes=m;
 }
 else if(msg.starts_with(L"{\"items\":")){
    failed=!validPayload(msg)||!vault::write(path,msg);sendUI(failed?L"error":L"saved");
 }
 else if(msg==L"lock"){
    transfer::reset();vault::session.clear();handoff=false;
    if(failed)prompt();
    else{
        ready=false;
        if(FAILED(web->NavigateToString(page)))PostMessage(win,WM_APP+20,0,0);
    }
 }
 else if(msg==L"check"||msg==L"download"){
    updates::start(win,msg==L"download");notifyVersion();
 }
 else if(msg==L"apply"&&handoff){sendUI(L"idle");}
 else if(msg==L"apply"&&!failed&&!updates::pending.empty()){
    if(updates::install()){vault::session.clear();PostMessage(win,WM_APP+20,0,0);}
    else{updates::pending.clear();updates::status=L"installError";notifyVersion();}
 }
}

LRESULT CALLBACK proc(HWND h,UINT m,WPARAM w,LPARAM l){
 switch(m){
 case WM_GETMINMAXINFO:((MINMAXINFO*)l)->ptMinTrackSize={840,560};return 0;
 case WM_SIZE:sizeView();return 0;
 case WM_APP+20:DestroyWindow(h);return 0;
 case updates::complete:
   updates::finish(reinterpret_cast<updates::Result*>(l));
   notifyVersion();return 0;
 case transfer::picker:transfer::pick(w!=0);return 0;
 case WM_CLOSE:if(web&&ready&&(vault::session.open||failed)){web->PostWebMessageAsString(L"closing");return 0;}break;
 case WM_DESTROY:PostQuitMessage(0);return 0;
 case WM_TIMER:
 if(w==2&&!demo){
   if(vault::session.open&&!handoff&&GetTickCount64()-activity>=timeoutMinutes*60000ULL){
      handoff=true;sendUI(L"idle");
   }
   return 0;
 }
 if(demo){
 KillTimer(h,1);ComPtr<IStream> stream;
 if(FAILED(SHCreateStreamOnFileEx(previewTable?L"table.png":L"graph.png",STGM_WRITE|STGM_FAILIFTHERE|STGM_SHARE_EXCLUSIVE,FILE_ATTRIBUTE_NORMAL,TRUE,nullptr,&stream))){PostQuitMessage(9);return 0;}
 web->CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG,stream.Get(),Callback<ICoreWebView2CapturePreviewCompletedHandler>([stream](HRESULT hr){stream->Commit(STGC_DEFAULT);PostQuitMessage(FAILED(hr)?8:0);return S_OK;}).Get());return 0;}
 }
 return DefWindowProc(h,m,w,l);
}


int WINAPI wWinMain(HINSTANCE hi,HINSTANCE,LPWSTR args,int){
 demo=S(args).find(L"--preview")==0;
 previewTable=S(args).find(L"--preview-table")==0;
 HANDLE mutex=nullptr;
 int tries=S(args).starts_with(L"--after-update")?150:1;
 while(tries--){
   mutex=CreateMutex(nullptr,FALSE,demo?L"Local\\OrbitPreview":L"Local\\OrbitAccountsV1");
   if(!mutex||GetLastError()!=ERROR_ALREADY_EXISTS)break;
   CloseHandle(mutex);mutex=nullptr;Sleep(100);
 }
 if(!mutex){MessageBox(nullptr,L"[[Close the other window first]] Onyx [[or]] Orbit.",L"Onyx",0);return 1;}
 wchar_t dir[MAX_PATH];if(FAILED(SHGetFolderPath(nullptr,CSIDL_LOCAL_APPDATA,nullptr,0,dir)))return 2;
 S folder=S(dir)+(demo?L"\\OnyxPreview":L"\\OrbitAccounts");CreateDirectory(folder.c_str(),nullptr);
 path=folder+L"\\accounts.dat";
 if(!demo)chooseGate();
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 winrt::init_apartment(winrt::apartment_type::single_threaded);
 WNDCLASS wc{};wc.hInstance=hi;wc.hIcon=LoadIcon(hi,MAKEINTRESOURCE(101));wc.lpfnWndProc=proc;wc.lpszClassName=L"OnyxWindow";wc.hCursor=LoadCursor(nullptr,IDC_ARROW);RegisterClass(&wc);
 win=CreateWindow(wc.lpszClassName,L"Onyx",WS_OVERLAPPEDWINDOW,CW_USEDEFAULT,CW_USEDEFAULT,1440,890,nullptr,nullptr,hi,nullptr);
 color(false);if(!demo)ShowWindow(win,SW_SHOWMAXIMIZED);else ShowWindow(win,SW_SHOWNOACTIVATE);
 if(!demo){SetTimer(win,2,1000,nullptr);updates::start(win,false);}
 auto hr=CreateCoreWebView2EnvironmentWithOptions(nullptr,(folder+L"\\UI").c_str(),nullptr,Callback<ICoreWebView2CreateCoreWebView2EnvironmentCompletedHandler>([](HRESULT hr,ICoreWebView2Environment* env){
 if(FAILED(hr)||!env){fail();return S_OK;}
 auto result=env->CreateCoreWebView2Controller(win,Callback<ICoreWebView2CreateCoreWebView2ControllerCompletedHandler>([](HRESULT hr,ICoreWebView2Controller* ctrl){
 if(FAILED(hr)||!ctrl){fail();return S_OK;}controller=ctrl;ctrl->get_CoreWebView2(&web);sizeView();
 ComPtr<ICoreWebView2Settings> settings;web->get_Settings(&settings);
 settings->put_AreDevToolsEnabled(FALSE);settings->put_AreDefaultContextMenusEnabled(FALSE);
 ComPtr<ICoreWebView2Settings3> keys;if(SUCCEEDED(settings.As(&keys)))keys->put_AreBrowserAcceleratorKeysEnabled(FALSE);settings->put_IsStatusBarEnabled(FALSE);settings->put_IsZoomControlEnabled(FALSE);
 ComPtr<ICoreWebView2Settings4> privacy;if(SUCCEEDED(settings.As(&privacy))){privacy->put_IsPasswordAutosaveEnabled(FALSE);privacy->put_IsGeneralAutofillEnabled(FALSE);}
 EventRegistrationToken t;
 web->add_NavigationStarting(Callback<ICoreWebView2NavigationStartingEventHandler>([](ICoreWebView2*,ICoreWebView2NavigationStartingEventArgs*a){if(ready)a->put_Cancel(TRUE);return S_OK;}).Get(),&t);
 web->add_WebMessageReceived(Callback<ICoreWebView2WebMessageReceivedEventHandler>([](ICoreWebView2*,ICoreWebView2WebMessageReceivedEventArgs*a){
 LPWSTR p=nullptr;if(FAILED(a->TryGetWebMessageAsString(&p)))return S_OK;S msg=p;SecureZeroMemory(p,msg.size()*sizeof(wchar_t));CoTaskMemFree(p);
 handleMessage(msg);vault::wipe(msg);
 return S_OK;}).Get(),&t);
 web->NavigateToString(page);return S_OK;}).Get());if(FAILED(result))fail();return S_OK;}).Get());
 if(FAILED(hr))fail();
 MSG m;while(GetMessage(&m,nullptr,0,0)>0){TranslateMessage(&m);DispatchMessage(&m);}
 if(controller)controller->Close();web.Reset();controller.Reset();vault::session.clear();winrt::uninit_apartment();return int(m.wParam);
}
