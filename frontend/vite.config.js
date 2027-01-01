import {handle} from '../api/room.js';
import {ttl} from '../backend/src/rooms.js';
import { defineConfig } from 'vite';

export default defineConfig({
  root: 'frontend',
  plugins: [{
    name: 'local-room-api',
    async configureServer(server){
      const {DatabaseSync}=await import('node:sqlite');
      const db=new DatabaseSync('.rooms.sqlite');
      db.exec('CREATE TABLE IF NOT EXISTS rooms (id TEXT PRIMARY KEY, data TEXT, expires INTEGER)');
      const store={
        read:k=>db.prepare('SELECT data FROM rooms WHERE id=? AND expires>?').get(k,Date.now())?.data,
        save(k,old,next){
          db.prepare('DELETE FROM rooms WHERE expires<=?').run(Date.now());
          return db.prepare('INSERT INTO rooms VALUES (?,?,?) ON CONFLICT(id) DO UPDATE SET data=excluded.data, expires=excluded.expires WHERE rooms.data=?').run(k,next,Date.now()+ttl*1000,old??null).changes;
        }
      };
      server.httpServer?.once('close',()=>db.close());
      server.middlewares.use('/api/room',async(req,res)=>{
        res.setHeader('Content-Type','application/json');
        try{
          let raw='';
          for await(const chunk of req){raw+=chunk;if(raw.length>35000)throw Error()}
          res.end(JSON.stringify(await handle(JSON.parse(raw),store)));
        }catch(e){res.statusCode=e.status||400;res.end(JSON.stringify({error:e.status?e.message:'Bad request'}))}
      });
    }
  }],
  publicDir: 'public',
  build: {
    outDir: '../dist',
    emptyOutDir: true,
  },
});
