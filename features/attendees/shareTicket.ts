/** Opens the phone's share sheet (email, Messenger, SMS). On computers it copies the link. */
export async function shareTicket(name: string, token: string) {
  const url = `${window.location.origin}/ticket/${token}`;
  try {
    if (navigator.share) {
      await navigator.share({ title: "Your event ticket", text: `Ticket for ${name}`, url });
      return "";
    }
    await navigator.clipboard.writeText(url);
    return `Ticket link for ${name} copied.`;
  } catch {
    return "";
  }
}
