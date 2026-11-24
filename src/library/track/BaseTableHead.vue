<template>
  <thead>
    <tr>
      <th scope="col">
        #
      </th>
      <th scope="col" class="text-start">
        {{ $t('title') }}
      </th>
      <slot />
      <th scope="col" class="text-center">
        {{ $t('actions') }}
      </th>
    </tr>
  </thead>
</template>
