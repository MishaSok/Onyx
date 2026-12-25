"""Run after python build.py, in an x64 MSVC prompt. No personal vault or network."""
from pathlib import Path
import json
import secrets
import subprocess
import tempfile
import time

ROOT = Path(__file__).resolve().parents[1]
BUILD = ROOT / "build"
SDK = BUILD / "build/native"

NATIVE = r'''
    path=L"accounts.dat";
    testJob=args;
    if(S(args).starts_with(L"--after-update")){
        std::ofstream("restarted.ok")<<"ok"; return 0;
    }
    if(S(args).starts_with(L"fixture")){
        S legacyText=LR"(Orbit3{"items":[{"id":0,"name":"Fixture","user":"demo","pass":"","links":[],"notes":[{"title":"A","body":"B"}],"x":11,"y":12}],"idleMinutes":2})";
        DATA_BLOB input{DWORD(legacyText.size()*2),(BYTE*)legacyText.data()},blob{};
        if(!CryptProtectData(&input,L"Test",nullptr,nullptr,nullptr,CRYPTPROTECT_UI_FORBIDDEN,&blob))return 60;
        std::ofstream file("accounts.dat",std::ios::binary);
        file.write((char*)blob.pbData,blob.cbData);LocalFree(blob.pbData);
        return file.good()?0:61;
    }
    if(S(args).starts_with(L"swap")){
        if(updates::newer(L"v4.7.0")||updates::newer(L"v1.0.1")||
           !updates::newer(L"v1.0.10")||updates::newer(L"v1.0.3-beta"))return 70;
        const std::string fixture=R"({"draft":false,"prerelease":false,"tag_name":"v1.0.3","assets":[{"name":"Onyx.exe","size":5000,"digest":"sha256:0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef"}]})";
        winrt::init_apartment();
        updates::Release release;
        if(!updates::metadata(updates::Bytes(fixture.begin(),fixture.end()),release)||release.size!=5000)return 74;
        if(!vault::read(L"candidate.exe",updates::pending))return 71;
        updates::offer={L"v1.0.3",L"sha256:invalid",DWORD(updates::pending.size())};
        if(updates::install())return 72;
        updates::offer.digest=updates::sha256(updates::pending);
        if(!updates::install())return 73;
        return 0;
    }
'''

UI = r'''
const testSecret=SECRET
function check(value,label){if(!value)throw Error(label)}
async function waitFor(test,label){
  for(let i=0;i<200;i++){if(test())return;await new Promise(r=>setTimeout(r,50))}
  throw Error(label)
}
function enter(text){
  $('master').value=text;$('repeatPassword').value=text;$('gateForm').requestSubmit()
}
async function run(){
 await waitFor(()=>gateMode!=='','gate')
 check(!authorized&&!state,'premature access')
 const scenario=gateMode
 if(scenario==='unlock'){
   enter('intentionally wrong')
   await waitFor(()=>$('gateError').textContent&&!$('gateSubmit').disabled,'wrong password')
   check(!authorized&&!state,'wrong password accepted')
 }
 const job=await new Promise(resolve=>{
   const listener=e=>{if(e.data.startsWith('job:')){chrome.webview.removeEventListener('message',listener);resolve(e.data.slice(4))}}
   chrome.webview.addEventListener('message',listener);send('test-job')
 })
 const key=job==='rotated'?testSecret+'new':job.startsWith('target')?testSecret+'target':testSecret
 if(job==='rotated'){
   enter(testSecret)
   await waitFor(()=>$('gateError').textContent&&!$('gateSubmit').disabled,'old password')
   check(!authorized,'old password accepted')
 }
 enter(key)
 await waitFor(()=>authorized,'authentication')
 if(training)endTour()
 if(job){
   const copyKey='🔐'+testSecret+'copy'
   function submit(master,secret){
     $('currentKey').value=master;$('nextKey').value=secret
     if($('confirmKey'))$('confirmKey').value=secret
     $('vaultForm').requestSubmit()
   }
   if(job==='rotated'){check(A.length===2,'rotated data');send('test-ok');return}
   if(job==='targetDone'){
     check(A.length===2&&A[1].pass===testSecret&&A[0].links[0]===A[1].id&&A[1].links[0]===A[0].id,'restored links/password')
     check(A[0].notes.length===2&&A[0].notes[1].body==='Пример'&&A[1].image===state.library[0]&&state.library.length===2,'icons and notes')
     send('test-ok');return
   }
   if(job==='export'){
     add();a.pass=testSecret;a.name='Second'
     a.image=document.createElement('canvas').toDataURL();rememberIcon(a.image)
     const canvas=document.createElement('canvas');canvas.width=5;rememberIcon(canvas.toDataURL())
     A[0].links=[a.id];a.links=[A[0].id];A[0].notes.push({title:'2',body:'Пример'})
     changed();settings();$('saveCopy').click()
     await waitFor(()=>$('vaultForm'),'export form')
     submit(key,copyKey)
     await waitFor(()=>$('copyStatus')?.textContent===vaultText.created,'backup')
     $('rotateKey').click();submit(key+'wrong',key+'new')
     await waitFor(()=>$('vaultError')?.textContent===vaultText.wrong,'wrong current')
     submit(key,key+'new')
     await waitFor(()=>$('copyStatus')?.textContent===vaultText.changed,'rotate')
     send('test-ok');return
   }
   if(job==='targetCreate'){add();a.name='Local';changed();flush();await waitFor(()=>!waiting,'local');send('test-ok');return}
   check(A.length===1&&A[0].name==='Local','unexpected replacement')
   settings();$('openCopy').click()
   await waitFor(()=>$('vaultForm'),'import form')
   submit(key,job==='targetWrong'?copyKey+'bad':copyKey)
   if(['targetWrong','targetCorrupt'].includes(job)){
     await waitFor(()=>$('vaultError')?.textContent===vaultText.invalid,'bad backup')
     send('test-ok');return
   }
   await waitFor(()=>$('reviewCopy'),'review')
   if(job==='targetCancel'){vaultBack();send('test-ok');return}
   $('vaultGo').click();return
 }
 if(scenario==='unlock'){
   check(state.idleMinutes===1&&A[0].name==='Fixture','restored settings')
   check(A[0].notes[0].body==='B','restored note')
   send('test-ok');return
 }
 if(scenario==='create'){
   add();a.name='Fixture';a.notes.push({title:'A',body:'B'});changed()
 }else check(A.length===1&&A[0].notes[0].body==='B','legacy conversion')
 settings()
 $('idleMinutes').value='1';$('idleMinutes').dispatchEvent(new Event('change'))
 await waitFor(()=>!dirty&&!waiting,'save')
 if(scenario==='create')$('lockNow').click()
 else send('test-timeout')
}
window.addEventListener('error',e=>send('test-error:'+e.message))
run().catch(e=>send('test-error:'+e.message))
'''

def main():
    key = secrets.token_hex(20)
    with tempfile.TemporaryDirectory(dir=BUILD, ignore_cleanup_errors=True) as tmp:
        folder = Path(tmp)
        source = (BUILD / 'en/Onyx.cpp').read_text('utf-8')
        page = (BUILD / 'en/page.inc').read_text('utf-8').replace(')ONYX"\nLR"ONYX(', '')
        page = page.replace("if(securityMessage(s))return", "if(s.startsWith('job:')||securityMessage(s))return")
        page = page.replace('</script>', UI.replace("SECRET",json.dumps(key)) + '</script>')
        page = page.split('LR"ONYX(',1)[1].rsplit(')ONYX"',1)[0]
        parts = ['LR"ONYX('+page[i:i+3000]+')ONYX"' for i in range(0,len(page),3000)]
        (folder/'page.inc').write_text('const wchar_t* page =\n'+'\n'.join(parts)+';',encoding='utf-8')
        start=source.index(' wchar_t dir[MAX_PATH]')
        end=source.index(' if(!demo)chooseGate()',start)
        source=source[:start]+NATIVE+'\n S folder=L".";\n'+source[end:]
        source=source.replace('S path;', 'S path,testJob;')
        source=source.replace('OrbitAccountsV1','OnyxIsolatedSmoke'+secrets.token_hex(5))
        source=source.replace('updates::start(win,false);','')
        source=source.replace('ShowWindow(win,SW_SHOWMAXIMIZED)','ShowWindow(win,SW_HIDE)')
        source=source.replace(' handleMessage(msg);',r'''
 if(msg==L"test-ok")PostQuitMessage(0);
 else if(msg==L"test-job")sendUI(L"job:"+testJob);
 else if(msg==L"vault:save"||msg==L"vault:open"){
    transfer::file=L"copy.onyx";transfer::exporting=msg==L"vault:save";
    sendUI(transfer::exporting?L"vault:export":L"vault:import");
 }
 else if(msg==L"vault:commit"){
    handleMessage(msg);if(!vault::session.open)PostQuitMessage(0);
 }
 else if(msg==L"test-timeout"){
    if(timeoutMinutes!=1)PostQuitMessage(79);
    activity=GetTickCount64()-60001;
 }
 else if(msg.starts_with(L"test-error:")){
    std::wofstream("error.txt")<<msg;PostQuitMessage(80);
 }else handleMessage(msg);''')
        assert 'OrbitAccounts' not in source and 'S folder=L".";' in source
        (folder/'smoke.cpp').write_text(source,encoding='utf-8')
        subprocess.run(['cl','/nologo','/std:c++20','/utf-8','/EHsc','/MT',
            '/I'+str(SDK/'include'),'/I'+str(ROOT/'src'),'smoke.cpp','advapi32.lib',
            str(SDK/'x64/WebView2LoaderStatic.lib'),'/link','/SUBSYSTEM:WINDOWS'],
            cwd=folder,check=True)
        def run(*args):
            result=subprocess.run([folder/'smoke.exe',*args],cwd=folder,timeout=32)
            if result.returncode:
                error=folder/'error.txt'
                raise RuntimeError(error.read_text() if error.exists() else result.returncode)
        db=folder/'accounts.dat'
        run()
        for scenario in ['create','migrate']:
            if scenario=='migrate':
                run('fixture')
                run()
                assert list(folder.glob('accounts.dat.migration-*.bak'))
            content=db.read_bytes()
            assert content.startswith(b'ONYX\x04')
            for encoding in ['utf-8','utf-16le']:
                assert key.encode(encoding) not in content and 'Fixture'.encode(encoding) not in content
            run()
            print(scenario,'and restart passed')
        run('export')
        run('rotated')
        copy=folder/'copy.onyx'
        raw=copy.read_bytes()
        assert raw.startswith(b'ONYXBKP\x01') and key.encode('utf-16le') not in raw
        db.rename(folder/'source.dat')
        run('targetCreate')
        prior=db.read_bytes()
        run('targetWrong')
        copy.write_bytes(raw[:-1]+bytes([raw[-1]^1]))
        run('targetCorrupt')
        copy.write_bytes(raw)
        run('targetCancel')
        assert db.read_bytes()==prior
        run('targetRestore')
        assert next(folder.glob('accounts.dat.before-restore-*.bak')).read_bytes()==prior
        run('targetDone')
        print('Password rotation, portable backup and restore passed')
        before=db.read_bytes()
        candidate=(folder/'smoke.exe').read_bytes()+b'fixture'
        (folder/'candidate.exe').write_bytes(candidate)
        run('swap')
        for _ in range(100):
            if (folder/'restarted.ok').exists():break
            time.sleep(.05)
        assert (folder/'restarted.ok').exists() and (folder/'smoke.exe').read_bytes()==candidate
        assert before==db.read_bytes()
        print('Update and vault preservation passed')

if __name__=='__main__':
    main()
