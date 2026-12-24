/** Public utility barrel for ShopSense helpers. */
export {
  formatLocation,
  formatListSummary,
  formatStoreAnnouncement,
  formatCompletionSummary,
  describeError,
} from '../utils/format';
export {
  normalizeWords,
  matchProducts,
  compareByStoreLayout,
  groupByCategory,
} from '../utils/productMatching';
export { beepIntervalForDistance, beepZoneForDistance } from '../utils/beepCadence';
export { rssiToDistance, trilaterate, nearestNode } from '../utils/positioningMath';
