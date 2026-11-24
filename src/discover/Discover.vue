<template>
  <div class="discover-home">
    <ContentLoader :loading="loading">
      <PageBanner :title="greeting" eyebrow="WHERE WORDS FAIL, MUSIC SPEAKS" large />

      <section v-if="result['recently-added'].length" class="home-section">
        <div class="section-heading">
          <h2>Newest Albums</h2>
          <router-link :to="{name: 'albums', params: {sort: 'recently-added'}}">
            See all <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['recently-added']" carousel position-key="newest" />
      </section>

      <section v-if="result['recently-played'].length" class="home-section">
        <div class="section-heading">
          <h2>Recently Played</h2>
          <router-link :to="{name: 'albums', params: {sort: 'recently-played'}}">
            See all <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['recently-played']" carousel position-key="recently-played" />
      </section>

      <section v-if="result['most-played'].length" class="home-section">
        <div class="section-heading">
          <h2>Most Played</h2>
          <router-link :to="{name: 'albums', params: {sort: 'most-played'}}">
            See all <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result['most-played']" carousel position-key="most-played" />
      </section>

      <section v-if="result.genres.length" class="home-section genre-section">
        <div class="section-heading">
          <h2>Browse by genre</h2>
        </div>
        <router-link v-for="genre in result.genres" :key="genre.id" :to="{name: 'genre', params: {id: genre.id}}" class="genre-chip">
          {{ genre.name }}
        </router-link>
      </section>

      <section v-if="result.random.length" class="home-section">
        <div class="section-heading">
          <h2>Random Albums</h2>
          <router-link :to="{name: 'albums', params: {sort: 'random'}}">
            See all <Icon icon="chevron-right" />
          </router-link>
        </div>
        <AlbumList :items="result.random" carousel position-key="random" />
      </section>

      <EmptyIndicator v-if="empty" />
    </ContentLoader>
  </div>
</template>

<script lang="ts">
  import { defineComponent } from 'vue'
  import AlbumList from '@/library/album/AlbumList.vue'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import { Album, Genre } from '@/shared/api'
  import { orderBy } from 'lodash-es'

  export default defineComponent({
    components: { AlbumList, PageBanner },
    data() {
      return {
        loading: true as boolean,
        result: {
          'recently-added': [] as Album[],
          'recently-played': [] as Album[],
          'most-played': [] as Album[],
          random: [] as Album[],
          genres: [] as Genre[],
        }
      }
    },
    computed: {
      empty(): boolean {
        return Object.values(this.result).every(items => items.length === 0)
      },
      greeting(): string {
        const hour = new Date().getHours()
        if (hour >= 5 && hour < 12) return 'Good morning'
        if (hour >= 12 && hour < 17) return 'Good afternoon'
        if (hour >= 17 && hour < 22) return 'Good evening'
        return 'Welcome back'
      }
    },
    created() {
      const size = 18
      this.$api.getAlbums('recently-added', size).then(result => { this.result['recently-added'] = result })
      this.$api.getAlbums('recently-played', size).then(result => { this.result['recently-played'] = result; this.loading = false })
      this.$api.getAlbums('most-played', size).then(result => { this.result['most-played'] = result })
      this.$api.getAlbums('random', size).then(result => { this.result.random = result })
      this.$api.getGenres().then(result => { this.result.genres = orderBy(result, 'albumCount', 'desc') })
    },
  })
</script>

<style lang="scss">
  .discover-home { padding: 8px var(--discover-inline-padding, 0px) 30px; color: #f6f7ff; }
  .home-section { margin: 0 0 26px; }
  .section-heading { display: flex; align-items: center; justify-content: space-between; gap: 12px; margin: 0 0 10px; }
  .section-heading h2 { font-size: 1.75rem; font-weight: 600; letter-spacing: -.03em; margin: 0; color: #f5f6ff; }
  .section-heading > a {
    display: inline-flex;
    align-items: center;
    gap: .35rem;
    padding: .4rem .85rem;
    border: 1px solid rgba(214, 224, 255, .12);
    border-radius: 999px;
    color: #cbd3eb;
    background: rgba(188, 203, 242, .08);
    font-size: .84rem;
    white-space: nowrap;
    transition: color .18s ease, background .18s ease, border-color .18s ease;
  }
  .section-heading > a:hover {
    color: white;
    border-color: rgba(214, 224, 255, .24);
    background: rgba(188, 203, 242, .16);
    text-decoration: none;
  }
  .genre-chip {
    display: inline-flex;
    align-items: center;
    padding: .45rem 1rem;
    margin: 0 .55rem .55rem 0;
    border: 1px solid rgba(214, 224, 255, .07);
    border-radius: 999px;
    color: #cbd3eb;
    background: rgba(188, 203, 242, .09);
    font-size: .86rem;
    font-weight: 500;
    text-transform: capitalize;
    transition: color .18s ease, background .18s ease, border-color .18s ease;
  }
  .genre-chip:hover, .genre-chip:focus {
    color: white;
    border-color: rgba(214, 224, 255, .16);
    background: rgba(188, 203, 242, .16);
    text-decoration: none;
  }
  @media (max-width: 767px) {
    .discover-home { padding-bottom: 24px; }
  }
</style>
