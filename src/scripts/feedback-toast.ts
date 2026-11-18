export const feedbackToast = (root: ParentNode) => {
  const card = root.querySelector<HTMLElement>('[data-toast-card]')!;
  const message = card.querySelector<HTMLElement>('[data-toast-message]')!;
  let timer: number | undefined;

  const clear = () => {
    window.clearTimeout(timer);
    card.hidden = true;
    message.textContent = '';
  };

  return {
    clear,
    show: (text: string) => {
      clear();
      card.hidden = false;
      message.textContent = text;
      timer = window.setTimeout(clear, 5000);
    },
  };
};
