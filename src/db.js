
const sqlite3 = require('sqlite3').verbose()

const db = new sqlite3.Database('./movies.db')

function initializeDatabase() {
  db.run(`
    CREATE TABLE IF NOT EXISTS movies (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      year TEXT,
      rating REAL,
      description TEXT,
      poster TEXT,
      media_type TEXT,
      file_name TEXT,
      file_size INTEGER,
      drive TEXT,
      file_path TEXT UNIQUE
    )
  `)
}

function insertMovie(movie) {
  return new Promise((resolve, reject) => {
  db.run(
    `
    INSERT INTO movies (
      title,
      year,
      rating,
      description,
      poster,
      media_type,
      file_name,
      file_size,
      drive,
      file_path
    )
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)

    ON CONFLICT(file_path) DO UPDATE SET
      title=excluded.title,
      year=excluded.year,
      rating=excluded.rating,
      description=excluded.description,
      poster=excluded.poster,
      media_type=excluded.media_type,
      file_name=excluded.file_name,
      file_size=excluded.file_size,
      drive=excluded.drive
    `,
    [
      movie.title,
      movie.year,
      movie.rating,
      movie.description,
      movie.poster,
      movie.media_type,
      movie.file_name,
      movie.file_size,
      movie.drive,
      movie.file_path
    ],
    (err) => {
      if (err) reject(err)
      else resolve()
    }
  )
  })
}

  function getAllMovies() {
  return new Promise((resolve, reject) => {
    db.all(
      'SELECT * FROM movies ORDER BY title ASC',
      [],
      (err, rows) => {
        if (err) reject(err)
        else resolve(rows)
      }
    )
  })
}

function findMovie(title){
  return new Promise((resolve,reject)=>{
    db.all('SELECT * FROM movies WHERE title = ?', [title], (err, rows)=>{
      if(err) reject(err); else resolve(rows)
    })
  })
}

  function deleteMovie(filePath) {
  return new Promise((resolve, reject) => {
    db.run(
      'DELETE FROM movies WHERE file_path = ?',
      [filePath],
      (err) => {
        if (err) reject(err)
        else resolve()
      }
    )
  })
}

export {
  initializeDatabase,
  insertMovie,
  findMovie,
  getAllMovies,
  deleteMovie
}