import { confirmItemPickup } from '../database/repository';
import { speak } from './speechService';
import { audioBeepService } from './audioBeepService';
export { verifySpokenPickup } from '../utils/pickupVerification';

export async function confirmPickupWithAnnouncement(itemId, method, storeId = null) {
  const item = await confirmItemPickup(itemId, method, storeId);
  const message = `${item.name} picked up successfully.`;
  await speak(message, { interrupt: true });
  audioBeepService.playTone('near').catch(() => {});
  return { item, message };
}
