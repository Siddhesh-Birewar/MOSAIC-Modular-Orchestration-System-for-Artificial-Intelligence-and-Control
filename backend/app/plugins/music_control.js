// Fixed reviewed Music dictionary operations. All owner values arrive only in argv.
function run(argv) {
    var op=argv[0], title=argv[1]||'', selected=argv[2]||'';
    var music=Application('com.apple.Music');
    function track(t){return {id:String(t.persistentID()),name:String(t.name()),artist:String(t.artist()),album:String(t.album())};}
    function snapshot(){
        if(!music.running())return {running:false,state:'stopped',track:null};
        var state=String(music.playerState()),current=null;
        try{current=track(music.currentTrack());}catch(e){}
        return {running:true,state:state,track:current};
    }
    function result(code,extra){return JSON.stringify(Object.assign({operation:op,code:code},snapshot(),extra||{}));}
    if(op==='open'){music.activate();return result(music.running()?'verified':'unverified');}
    if(['play_named','play_album','play_artist','play_playlist','search'].indexOf(op)>=0&&!music.running())music.activate();
    if(!music.running())return result('music_not_running');
    if(op==='status')return result('verified');
    if(op==='volume'){
        if(!/^(?:100|[1-9]?[0-9])$/.test(title))return result('unverified');
        music.soundVolume=Number(title);
        var volume=Number(music.soundVolume());
        return result(volume===Number(title)?'verified':'unverified',{volume:volume});
    }
    var normalize=function(s){return String(s).toLowerCase().replace(/\s+/g,' ').trim();};
    if(op==='play_playlist'){
        var playlists=music.userPlaylists.whose({name:title})();
        if(!playlists.length)return result('library_track_not_found');
        if(playlists.length!==1)return result('ambiguous');
        var wanted=String(playlists[0].persistentID());
        music.play(playlists[0]);
        for(var attempt=0;attempt<5;attempt++){
            var current=snapshot();
            if(current.state==='playing'&&current.track&&String(music.currentPlaylist().persistentID())===wanted)
                return JSON.stringify(Object.assign({operation:op,code:'verified'},current));
            delay(0.2);
        }
        return result('playback_unverified');
    }
    if(['search','play_named','play_track','play_album','play_artist'].indexOf(op)>=0){
        var found;
        if(op==='play_track')found=music.libraryPlaylists[0].tracks.whose({persistentID:selected})();
        else if(op==='play_artist')found=music.libraryPlaylists[0].tracks.whose({artist:title})();
        else if(op==='play_album')found=music.libraryPlaylists[0].tracks.whose({album:title})();
        else found=music.search(music.libraryPlaylists[0],{for:title,only:'songs'});
        var candidates=[],chosen=null,total=0;
        var field=op==='play_album'?'album':op==='play_artist'?'artist':'name';
        for(var i=0;i<Math.min(found.length,100);i++){
            var row=track(found[i]);
            if((op==='play_track'&&row.id.toLowerCase()===selected.toLowerCase())||(op!=='play_track'&&normalize(row[field])===normalize(title))){total++;if(candidates.length<8)candidates.push(row);chosen=found[i];if(field!=='name')break;}
        }
        if(field==='name'&&found.length>100)return result('music_search_too_broad',{matches:candidates});
        if(total===0)return result('library_track_not_found',{matches:[]});
        if(op==='search'||total!==1)return result(total===1?'matches':'ambiguous',{matches:candidates});
        var expected=track(chosen);music.play(chosen,{once:true});
        // Verify observed state and identity, bounded to 0.8 s; no blind playback-success claim.
        for(var poll=0;poll<4;poll++){
            var observed=snapshot();if(observed.state==='playing'&&observed.track&&observed.track.id===expected.id)return JSON.stringify(Object.assign({operation:op,code:'verified'},observed));
            delay(0.2);
        }
        return result('playback_unverified');
    }
    var before=snapshot();
    if(op==='play'||op==='resume')music.play();
    else if(op==='pause')music.pause();
    else if(op==='next')music.nextTrack();
    else if(op==='previous')music.previousTrack();
    else return result('unsupported_operation');
    var after=snapshot(),verified=(op==='pause'?after.state==='paused':op==='play'||op==='resume'?after.state==='playing':after.track&&before.track&&after.track.id!==before.track.id);
    return result(verified?'verified':'playback_unverified');
}
