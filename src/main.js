import { app, BrowserWindow, ipcMain, dialog } from 'electron';
import path from 'path';
import fs from 'fs/promises';

import scanMovies from './scanner.js';
import getMovieData from './tmdb.js';

function createWindow() {
  const win = new BrowserWindow({
    width: 1400,
    height: 900,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      webSecurity: false
    }
  });
  if (MAIN_WINDOW_VITE_DEV_SERVER_URL) {
    win.loadURL(MAIN_WINDOW_VITE_DEV_SERVER_URL);
    } 
  else {
    win.loadFile(path.join(__dirname, `../renderer/${MAIN_WINDOW_VITE_NAME}/index.html`));
  }
}

app.whenReady().then(() => {
  createWindow();
})




ipcMain.handle('select-folder', async () => {
  let result = await dialog.showOpenDialog({
    properties: ['openDirectory', 'multiSelections']
  });

  if (result.canceled) return [];
  result = result.filePaths;
  let readed = undefined;
  try{
    readed = await fs.readFile('directories.json', {'encoding':'utf-8'});
  }
  catch(err){
    console.log(`ERROR: ${err}`);
  }
  let parsed = null;
  if(readed){
    parsed = await JSON.parse(readed);
    if(parsed.length){
      for(let i=0; i<result.length; i++){
        if(parsed.includes(result[i])){
          result.splice(i,1);
          i-=1;
        }
      }
    }
    parsed = [...parsed, ...result];
  }
  else{parsed = result};
  await fs.writeFile('directories.json', JSON.stringify(parsed),{'encoding':'utf-8'});
  for (let folderPath of parsed) {
      await scanFolder(folderPath)
  }
  return await db.getAllMovies()
})


ipcMain.handle('scan-selected-folders', async (event, folders) => {
  for (const folder of folders) {
    await scanFolder(folder)
  }
  return await db.getAllMovies()
})


ipcMain.handle('scan-all-folders', async () => {
  const folders = await getDirectories()
  for (const folder of folders) {
    await scanFolder(folder)
  }
  return await db.getAllMovies()
})

async function getDirectories() {
  try{
    const data = await fs.readFile(
      'directories.json',
      { encoding: 'utf-8' }
    )
    return JSON.parse(data)
  }
  catch(err){
    return []
  }
}
ipcMain.handle('get-directories', async () => {
  return await getDirectories()
})




