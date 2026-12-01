async function scanFolder(folderPath) {
    const files = scanMovies(folderPath);
    const existing = await db.getAllMovies()
    const existingPaths = new Set(existing.map(m => m.file_path))
    const currentPaths = new Set(files.map(f => f.path))

    for (const file of files) {
      if (!existingPaths.has(file.path)) {
        const movieData = await getMovieData(file.title)

        if (movieData) {
          await db.insertMovie({
          ...movieData,
          file_name: file.fileName,
          file_size: file.size,
          drive: file.drive,
          file_path: file.path
          })
        } else {
          await db.insertMovie({
          title: file.title,
          year: '',
          rating: 0,
          description: 'No TMDB data found',
          poster: '',
          media_type: 'unknown',
          file_name: file.fileName,
          file_size: file.size,
          drive: file.drive,
          file_path: file.path
        })
        }
      }
    }
  for (const movie of existing) {
    if (movie.file_path.startsWith(folderPath) &&
      !currentPaths.has(movie.file_path)) {
      await db.deleteMovie(movie.file_path)
    }
  }
}


