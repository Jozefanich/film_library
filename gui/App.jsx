import { useEffect, useState } from 'react'

function App() {
  const [movies, setMovies] = useState([]);
  const [search, setSearch] = useState('');
  const [videoSrc, setVideoSrc] = useState(null);

  const [activeMovie, setActiveMovie] = useState(null);
  const [selectedSeason, setSelectedSeason] = useState('');
  // const [selectedEpisode, setSelectedEpisode] = useState('');
  const [currentSeason, setCurrentSeason] = useState('');

  const [directories, setDirectories] = useState([]);
  const [checkedFolders, setCheckedFolders] = useState([]);

  const [sortBy, setSortBy] = useState('');
  const [filterType, setFilterType] = useState('');

  const [showConfirm, setShowConfirm] = useState(false);
  const [showConfirmTarget, setShowConfirmTarget] = useState('');

  useEffect(() => {
    loadMovies();
    loadDirectories();
  }, [])

  function compose_movies(movie_data){
    const compose = movie_data.reduce((acc, item)=>{
      const key = item.title.trim().toLowerCase();
      if(!acc[key]){acc[key]=[];}
      const regex = /(?:s(?:eason)?[\s_.-]*(\d+)[\s_.-]*e(?:pisode)?[\s_.-]*(\d+)|(\d+)[\s_.-]*x[\s_.-]*(\d+)|(\d+)[\s_.-]*(?:сезон)[\s_.-]*(\d+)[\s_.-]*(?:серия|епізод)|(?<=[\s_.-]|^)(\d{1,2})[\s_.-](\d{2})(?=[\s_.-]|$))/i;
      const match = item.file_name.toLowerCase().match(regex);
      let seasonKey = "movie";
      let episode = null;
      if(match){
        const nums = match.slice(1).filter(val => val !== undefined);
        seasonKey = parseInt(nums[0], 10).toString();
        episode = parseInt(nums[1], 10);
      }
      if(!acc[key][seasonKey]){acc[key][seasonKey]=[];}
      acc[key][seasonKey].push({...item, episode: episode});
      return acc;
    },{});
    return compose;
  }

  async function loadMovies() {
    const data = await window.electronAPI.getMovies();
    const composed = compose_movies(data);
    setMovies(composed)
  }

  async function loadDirectories() {
    const data = await window.electronAPI.getDirectories();
    setDirectories(data);
  }

  async function handleSelectFolder() {
    const data = await window.electronAPI.selectFolder();
    const composed = compose_movies(data);
    setMovies(composed);
    loadDirectories()
  }
  
  async function scanSelected() {
    if (!checkedFolders.length) return
    const data = await window.electronAPI.scanSelectedFolders(checkedFolders);
    const composed = compose_movies(data);
    setMovies(composed)
  }
  
  async function deleteSelected() {
    if (!checkedFolders.length) return;
    const data = await window.electronAPI.deleteSelectedFolders(checkedFolders);
    setDirectories(data);
    setCheckedFolders([]);
    await loadMovies();
  }
  async function scanAll() {
    const data = await window.electronAPI.scanAllFolders();
    const composed = compose_movies(data);
    setMovies(composed);
  }

  function openVideo(movie) {
    const seasonsKeys = Object.keys(movie).sort((a, b) => Number(a) - Number(b));
    const firstElem = seasonsKeys[0];
    const sorted = movie[firstElem].sort((a,b)=>a.episode-b.episode);
    const first_episode = sorted[0];
    if (!first_episode?.file_path) return;
    setSelectedSeason(movie);
    setCurrentSeason(firstElem);
    // setSelectedEpisode(Number(first_episode.id));
    setActiveMovie(first_episode);
    const fixedPath = first_episode.file_path.replace(/\\/g, '/');
    setVideoSrc(`file:///${fixedPath}`);
  }

  function removeVideo(movieGroup){
    const paths = [];
    Object.values(movieGroup).forEach(season => {
      season.forEach(ep => {paths.push(ep.file_path);});
    });
    window.electronAPI.removeMovie(paths).then(() => {
      loadMovies();
    });
  }
  
  function setVideo(id, season=null){
    if(!id) return;
    const targetSeason = season ? season : currentSeason;
    const episodes = selectedSeason[targetSeason] || [];
    const movie = episodes.find(e => e.id === Number(id));
    if(!movie) return;
    // setSelectedEpisode(Number(id));
    setActiveMovie(movie);
    const fixedPath = movie.file_path.replace(/\\/g,'/');
    setVideoSrc(`file:///${fixedPath}`);
  }
  function getDisplayMovie(movieGroup) {
    const firstKey = Object.keys(movieGroup)[0];
    return movieGroup[firstKey][0];
  }

  let filteredMovies = Object.entries(movies).filter(([title,movies]) =>
    title?.toLowerCase().includes(search.toLowerCase())
  );
  if (filterType) {
    filteredMovies = filteredMovies.filter(
      ([title, movie]) => {
        const firstKey = Object.keys(movie)[0]
        return movie[firstKey][0].media_type === filterType
      }
    );
  }
  if (sortBy === 'rating') {
     filteredMovies.sort((a, b) => (getDisplayMovie(b[1]).rating || 0) - (getDisplayMovie(a[1]).rating || 0));
  }
  if (sortBy === 'year') {
     filteredMovies.sort((a, b) => Number(getDisplayMovie(b[1]).year || 0) - Number(getDisplayMovie(a[1]).year || 0));
  }
  return (
    <div className="container">
      <header className="header">
        <button onClick={handleSelectFolder}>
          Сканувати папку
        </button>
        <input
          type="text"
          placeholder="Пошук фільму..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        <select
          value={sortBy}
          onChange={(e)=>setSortBy(e.target.value)}>
          <option value="">Сортування</option>
          <option value="rating">За рейтингом</option>
          <option value="year">За роком</option>
        </select>
        <select
          value={filterType}
          onChange={(e)=>setFilterType(e.target.value)}>
          <option value="">Усі</option>
          <option value="movie">Фільми</option>
          <option value="tv">Серіали</option>
        </select>
      </header>

      {directories.length>0 && (
      <div className="directories">
        <h3>Збережені папки</h3>
        <div>
        {directories.map(folder => (
          <label key={folder}className="directory-item">
            <input type="checkbox"
              checked={checkedFolders.includes(folder)}
              onChange={(e) => {
                if (e.target.checked) {
                  setCheckedFolders([
                    ...checkedFolders,
                    folder
                  ]);
                } else {
                  setCheckedFolders(
                    checkedFolders.filter(f => f !== folder)
                  );
                }
              }}/>{folder}
          </label>
        ))}</div>
        <div className="directory-buttons">
          <button onClick={scanSelected}>
            Перевірити вибрані
          </button>
          <button onClick={scanAll}>
            Перевірити всі
          </button>
          <button onClick={deleteSelected}>
            Видалити обрані
          </button>
        </div>
      </div>)}
      <div className="movies-grid">

        {filteredMovies.map(([title, movie]) => {
          const firstKey = Object.keys(movie)[0];
          const display = movie[firstKey][0];
          return (
          <div className="movie-card" key={display.id}>
            {display.poster ? (
              <img
                src={`https://image.tmdb.org/t/p/original/${display.poster}`}
                alt={display.title}
                className="movie-poster"/>
            ) : (
              <div className="no-poster">Немає постера</div>
            )}
            <h2>{display.title}</h2>
            <p>📄 {display.file_name}</p>
            <p>💾 {(display.file_size / 1024 / 1024).toFixed(2)} MB</p>
            <p>🖴 {display.drive}</p>
            <p>📁 {display.file_path}</p>

            {display.year && (<p>{display.year}</p>)}

            {display.rating ? (
              <p>⭐ {display.rating}</p>
            ) : (
              <p>⭐ Немає рейтингу</p>
            )}

            {display.media_type && (
              <p>🎞 {display.media_type}</p>
            )}

            {display.description ? (
              <p className="description">{display.description}</p>
            ) : (
              <p className="description">Немає опису</p>
            )}

            <button onClick={() => openVideo(movie)}>▶ Дивитися</button>
            <div>
              <button className='delete-button' onClick={()=>{setShowConfirm((showConfirmTarget==title?!showConfirm:true));setShowConfirmTarget(title)}}>
               🗑 Видалити
              </button>
              {showConfirm && showConfirmTarget==title &&(
                <div className='delete-confirm'>
                  <p>Ви впевнені?</p>
                  <div>
                    <button className='no-confirm' onClick={()=>{setShowConfirm(false);setShowConfirmTarget('')}}>Ні</button>
                    <button className='yes-confirm' onClick={()=>{removeVideo(movie); setShowConfirm(false);setShowConfirmTarget('')}}>Так</button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )})}

      </div>
      {activeMovie && (
      <div className="player-modal">
        <div className="player-content">
          {videoSrc && (<>
          <video
            controls
            autoPlay
            style={{ width: '100%' }}
            src={videoSrc}
          />
          <button onClick={() => {setVideoSrc(null), setActiveMovie(null)}}>
            Закрити
          </button>
          {activeMovie.media_type==='tv'?
              <div className="player-controls">
                <select name="season" id="season"
                    value={currentSeason}
                    onChange={(e)=>{
                      const season = e.target.value;
                      setCurrentSeason(season);
                      const ep = selectedSeason[season].sort((a,b)=>a.episode-b.episode)[0];
                      setVideo(ep.id, season);
                    }}>
              {Object.keys(selectedSeason).map(season=>{
                return <option value={season} key={season}>{season} сезон</option>
              })}</select>
                <select name="episode" id="episode"
                    onChange={(e)=>setVideo(e.target.value)}>
                    {selectedSeason[currentSeason] ?.sort((a,b)=>a.episode-b.episode).map(item => (
                    <option value={item.id} key={item.id}>Епізод {item.episode} - {item.title}</option>))}
                </select>
          </div> : null
          }</>)}
        </div>
      </div>
      )}
      <button className="scroll-top" onClick={() =>
          window.scrollTo({
            top: 0,
            behavior: 'smooth'
          })
        }>↑</button>
    </div>
  )
}
export default App