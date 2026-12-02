import { ref } from 'vue'

// The shell keys the builder on this count, so raising it mounts a new builder: square one, the same as a fresh page load.
export const builderKey = ref(0)
export const startOver = () => { builderKey.value += 1 }
