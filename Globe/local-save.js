// One local atlas per viewer path. Resolve writes only after the transaction commits.
export function localAtlas(action,snapshot){
  return new Promise((resolve,reject)=>{
    const open=indexedDB.open('world-p-atlas',1);
    open.onupgradeneeded=()=>open.result.createObjectStore('projects');
    open.onerror=()=>reject(open.error);
    open.onsuccess=()=>{
      const db=open.result,tx=db.transaction('projects',action==='save'?'readwrite':'readonly');
      const projects=tx.objectStore('projects'),key=new URL('.',location.href).pathname;
      const request=action==='save'?projects.put(snapshot,key):projects.get(key);
      tx.oncomplete=()=>{db.close();resolve(request.result)};
      tx.onabort=()=>{db.close();reject(tx.error||Error('Local storage unavailable'))};
    };
  });
}

let revision;

export async function loadDiskAtlas(){
  const response=await fetch('/api/atlas',{cache:'no-store'});
  if(!response.ok || !response.headers.get('ETag'))throw Error('Start the wiki with python3 serve.py to enable disk saves.');
  const saved=response.status===204?null:await response.json();
  revision=response.headers.get('ETag');
  return saved;
}

export async function saveDiskAtlas(snapshot){
  if(!revision)throw Error('Disk save unavailable. Start the wiki with python3 serve.py and reopen the editor.');
  const response=await fetch('/api/atlas',{
    method:'PUT',headers:{'Content-Type':'application/json','If-Match':revision},
    body:JSON.stringify(snapshot)
  });
  if(response.status===412)throw Error('Another tab saved first. Export your edits before reloading.');
  if(!response.ok || !response.headers.get('ETag'))throw Error('Disk save failed. Keep this tab open and retry.');
  revision=response.headers.get('ETag');
}
