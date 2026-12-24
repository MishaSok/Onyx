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
using namespace Microsoft::WRL;
using namespace std;
using S=wstring;

#include <dwmapi.h>
#pragma comment(lib,"gdiplus")
#pragma comment(lib,"dwmapi")
struct Note{S title,body;};
vector<Note> notes;
int current=-1,hover=-1;
bool legacy=false;
struct Account {S name,user,pass,note; int x,y; vector<int> links;vector<Note> notes;};
vector<Account> db;
S path;
S json;
bool backup=false;
bool save(S payload){
 if(payload.size()>200000000)return false;
 S data=L"Orbit3"+payload;
 DATA_BLOB in{DWORD(data.size()*2),(BYTE*)data.data()},out{};
 BOOL ok=CryptProtectData(&in,L"Onyx",nullptr,nullptr,nullptr,CRYPTPROTECT_UI_FORBIDDEN,&out);
 SecureZeroMemory(in.pbData,in.cbData);
 if(!ok)return false;
 S tmp=path+L".tmp";
 HANDLE f=CreateFile(tmp.c_str(),GENERIC_WRITE,0,nullptr,CREATE_ALWAYS,FILE_ATTRIBUTE_NORMAL,nullptr);
 DWORD n=0;
 ok=f!=INVALID_HANDLE_VALUE && WriteFile(f,out.pbData,out.cbData,&n,nullptr)&&n==out.cbData&&FlushFileBuffers(f);
 if(f!=INVALID_HANDLE_VALUE)CloseHandle(f);
 LocalFree(out.pbData);
 if(ok&&backup){S bak=path+L".pre3-"+to_wstring(GetTickCount64())+L".bak";if(!CopyFile(path.c_str(),bak.c_str(),TRUE))return false;backup=false;}
 return ok&&MoveFileEx(tmp.c_str(),path.c_str(),MOVEFILE_REPLACE_EXISTING|MOVEFILE_WRITE_THROUGH);
}
bool freshProfile=false;
bool load(){
 if(GetFileAttributes(path.c_str())==INVALID_FILE_ATTRIBUTES)return (freshProfile=GetLastError()==ERROR_FILE_NOT_FOUND);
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
 S ver(take(6),6);if(ver==L"Orbit3"){json.assign(p,left);left=0;ok=true;}else{backup=true;legacy=ver==L"Orbit1";if(!legacy&&ver!=L"Orbit2")throw 1;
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
 if(freshProfile&&json.empty())return L"{\"items\":[],\"welcome\":true}";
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
LRESULT CALLBACK proc(HWND h,UINT m,WPARAM w,LPARAM l){
 switch(m){
 case WM_GETMINMAXINFO:((MINMAXINFO*)l)->ptMinTrackSize={840,560};return 0;
 case WM_SIZE:sizeView();return 0;
 case WM_CLOSE:if(web&&ready){web->PostWebMessageAsString(L"closing");return 0;}break;
 case WM_DESTROY:PostQuitMessage(0);return 0;
 case WM_TIMER:if(demo){
 KillTimer(h,1);ComPtr<IStream> stream;
 if(FAILED(SHCreateStreamOnFileEx(previewTable?L"table.png":L"graph.png",STGM_WRITE|STGM_FAILIFTHERE|STGM_SHARE_EXCLUSIVE,FILE_ATTRIBUTE_NORMAL,TRUE,nullptr,&stream))){PostQuitMessage(9);return 0;}
 web->CapturePreview(COREWEBVIEW2_CAPTURE_PREVIEW_IMAGE_FORMAT_PNG,stream.Get(),Callback<ICoreWebView2CapturePreviewCompletedHandler>([stream](HRESULT hr){stream->Commit(STGC_DEFAULT);PostQuitMessage(FAILED(hr)?8:0);return S_OK;}).Get());return 0;}
 }
 return DefWindowProc(h,m,w,l);
}
#include "page.inc"

int WINAPI wWinMain(HINSTANCE hi,HINSTANCE,LPWSTR args,int){
 demo=S(args).find(L"--preview")==0;
 previewTable=S(args).find(L"--preview-table")==0;
 auto mutex=CreateMutex(nullptr,FALSE,demo?L"Local\\OrbitPreview":L"Local\\OrbitAccountsV1");
 if(!mutex||GetLastError()==ERROR_ALREADY_EXISTS){MessageBox(nullptr,L"[[Close the other window first]] Onyx [[or]] Orbit.",L"Onyx",0);return 1;}
 wchar_t dir[MAX_PATH];if(FAILED(SHGetFolderPath(nullptr,CSIDL_LOCAL_APPDATA,nullptr,0,dir)))return 2;
 S folder=S(dir)+(demo?L"\\OnyxPreview":L"\\OrbitAccounts");CreateDirectory(folder.c_str(),nullptr);
 path=folder+L"\\accounts.dat";
 if(!demo&&!load()){MessageBox(nullptr,L"[[Could not open the database. Your data has not been changed]].",L"Onyx",MB_ICONERROR);return 3;}
 SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
 CoInitializeEx(nullptr,COINIT_APARTMENTTHREADED);
 WNDCLASS wc{};wc.hInstance=hi;wc.hIcon=LoadIcon(hi,MAKEINTRESOURCE(101));wc.lpfnWndProc=proc;wc.lpszClassName=L"OnyxWindow";wc.hCursor=LoadCursor(nullptr,IDC_ARROW);RegisterClass(&wc);
 win=CreateWindow(wc.lpszClassName,L"Onyx",WS_OVERLAPPEDWINDOW,CW_USEDEFAULT,CW_USEDEFAULT,1440,890,nullptr,nullptr,hi,nullptr);
 color(false);if(!demo)ShowWindow(win,SW_SHOWMAXIMIZED);else ShowWindow(win,SW_SHOWNOACTIVATE);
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
 LPWSTR p=nullptr;if(FAILED(a->TryGetWebMessageAsString(&p)))return S_OK;S msg=p;CoTaskMemFree(p);
 if(msg==L"ready"&&!ready){ready=true;web->PostWebMessageAsString(demo?(previewTable?L"demo-table":L"demo"):dataJSON().c_str());}
 else if(msg==L"light"||msg==L"dark")color(msg==L"light");
 else if(msg==L"exit"&&!failed)DestroyWindow(win);
 else if(demo&&msg==L"shot"){SetTimer(win,1,1000,nullptr);}
 else if(!demo&&msg.starts_with(L"{\"items\":")){
 failed=!save(msg);web->PostWebMessageAsString(failed?L"error":L"saved");}
 return S_OK;}).Get(),&t);
 web->NavigateToString(page);return S_OK;}).Get());if(FAILED(result))fail();return S_OK;}).Get());
 if(FAILED(hr))fail();
 MSG m;while(GetMessage(&m,nullptr,0,0)>0){TranslateMessage(&m);DispatchMessage(&m);}
 if(controller)controller->Close();web.Reset();controller.Reset();CoUninitialize();return int(m.wParam);
}
