import { HttpClient } from "@angular/common/http";
import { computed, effect, inject, Injectable, signal } from "@angular/core";
import { environment } from "src/environments/environment";
import { GiphyResponse } from "../interfaces/giphy.interfaces";
import { Gif } from "../interfaces/gif.interface";
import { GifMapper } from "../mapper/gif.mapper";
import { map, tap } from "rxjs";

const GIF_KEY = 'gifs';

const loadFromLocalStorage = () => {
  const gifsFromLocalStorage = localStorage.getItem(GIF_KEY) ?? '{}'; //Record<string, gifs[]>
  const gifs = JSON.parse(gifsFromLocalStorage);

  return gifs;
};

@Injectable({providedIn: 'root'})
export class GifService{

  private http = inject(HttpClient);

  trendingGifs = signal<Gif[]>([])
  trendingGisLoading = signal(true);

  searchHistory = signal<Record<string, Gif[]>>(loadFromLocalStorage());
  searchHistoryKeys = computed(() => Object.keys(this.searchHistory()));

  constructor(){
    this.loadTrendingGifs();
  }

  saveGifsToLocalStorage = effect(() => {
    const historyString = JSON.stringify(this.searchHistory());
    localStorage.setItem(GIF_KEY, historyString);
  });

  loadTrendingGifs(){
      this.http.get<GiphyResponse>(`${environment.giphyUrl}/gifs/trending`,
        {
          params:{
            api_key: environment.giphyApiKey,
            limit: 20,
          }
        }).subscribe((resp) =>{
          const gifs = GifMapper.mapGiphyItemToGifArray(resp.data);
          this.trendingGifs.set(gifs);
          this.trendingGisLoading.set(false);
          console.log(gifs)
        });
  }

  searchGifs(query: string){
    return this.http.get<GiphyResponse>(`${environment.giphyUrl}/gifs/search`, {
        params: {
          api_key: environment.giphyApiKey,
          limit: 20,
          q: query,
        },
      }).pipe(
        map(({ data }) => data),
        map((items) => GifMapper.mapGiphyItemToGifArray(items)),

        //Historial
        tap((items) => {
          this.searchHistory.update((history) => ({
            ...history,
            [query.toLowerCase()]: items,
          }));
        }),
      );
      // .subscribe((resp) =>{
      //   const gifs = GifMapper.mapGiphyItemToGifArray(resp.data);
      //   //this.trendingGifs.set(gifs);
      //   console.log({search: gifs});
      //   return gifs;
      // });
  }

  getHistoryGifs(query: string): Gif[] {
    return this.searchHistory()[query] ?? [];
  }
}
