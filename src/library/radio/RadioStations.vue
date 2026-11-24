<template>
  <ContentLoader v-slot :loading="items === null">
    <PageBanner :title="$t('radio')" />
    <div class="d-flex justify-content-end align-items-start mb-2">
      <b-button variant="transparent" :disabled="unsupported" @click="openAddModal">
        <Icon icon="plus" />
      </b-button>
    </div>

    <TrackList v-if="items.length > 0" :tracks="items" no-artist no-album no-duration>
      <template #context-menu="{ item }">
        <DropdownItem icon="edit" @click="openEditModal(item)">
          {{ $t('edit') }}
        </DropdownItem>
        <hr class="dropdown-divider">
        <DropdownItem icon="x" variant="danger" @click="deleteRadioStation(item)">
          {{ $t('delete') }}
        </DropdownItem>
      </template>
    </TrackList>
    <EmptyIndicator v-else-if="unsupported" :label="$t('notSupported')" />
    <EmptyIndicator v-else />

    <EditModal v-model:visible="modalVisible" :item="editItem" @confirm="saveRadioStation">
      <template #title="{ item }">
        {{ item?.id ? $t('editRadioStation') : $t('addRadioStation') }}
      </template>
      <template #default="{ item }">
        <div class="mb-3">
          <label class="form-label">{{ $t('name') }}</label>
          <input v-model="item.title" class="form-control" type="text">
        </div>
        <div class="mb-3">
          <label class="form-label">{{ $t('streamUrl') }}</label>
          <input v-model="item.url" class="form-control" type="text">
        </div>
        <div class="mb-3">
          <label class="form-label">{{ $t('homePageUrl') }}</label>
          <input v-model="item.description" class="form-control" type="text">
        </div>
      </template>
    </EditModal>
  </ContentLoader>
</template>
<script lang="ts">
  import { defineComponent } from 'vue'
  import { RadioStation, UnsupportedOperationError } from '@/shared/api'
  import PageBanner from '@/shared/components/PageBanner.vue'
  import ContentLoader from '@/shared/components/ContentLoader.vue'
  import EditModal from '@/shared/components/EditModal.vue'
  import TrackList from '@/library/track/TrackList.vue'

  export default defineComponent({
    components: {
      PageBanner,
      TrackList,
      ContentLoader,
      EditModal,
    },
    data() {
      return {
        items: null as null | RadioStation[],
        unsupported: false,
        modalVisible: false,
        editItem: {},
      }
    },
    async created() {
      try {
        this.items = await this.$api.getRadioStations()
      } catch (err) {
        if (err instanceof UnsupportedOperationError) {
          this.items = []
          this.unsupported = true
          return
        }
        throw err
      }
    },
    methods: {
      openAddModal() {
        this.editItem = {}
        this.modalVisible = true
      },
      openEditModal(item: RadioStation) {
        this.editItem = item
        this.modalVisible = true
      },
      deleteRadioStation(item: RadioStation) {
        this.$api.deleteRadioStation(item.id)
        this.items = this.items!.filter(x => x.id !== item.id)
      },
      async saveRadioStation(item: RadioStation) {
        this.editItem = {}
        if (item.id) {
          this.items = await this.$api.updateRadioStation(item)
        } else {
          this.items = await this.$api.addRadioStation(item.title, item.url, item.description)
        }
      },
    },
  })
</script>
