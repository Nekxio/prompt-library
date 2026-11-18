export const activateSourceFields = (
  group: HTMLFieldSetElement,
  onChange: () => void,
) => {
  const name = group.dataset.sources!;
  const list = group.querySelector<HTMLElement>('[data-source-rows]')!;
  const firstRow = list.firstElementChild!;
  const add = group.querySelector<HTMLButtonElement>('[data-add-source]')!;

  const numberRows = () => {
    [...list.children].forEach((row, index) => {
      const number = index + 1;
      const input = row.querySelector('textarea')!;
      input.id = `field-${name}-${number}`;
      const label = row.querySelector('label')!;
      label.htmlFor = input.id;
      label.textContent = `Source ${number}`;
      const remove = row.querySelector<HTMLButtonElement>(
        '[data-remove-source]',
      )!;
      remove.setAttribute('aria-label', `Retirer la source ${number}`);
      remove.hidden = list.childElementCount < 2;
    });
  };
  const appendRow = (value: string) => {
    const row = firstRow.cloneNode(true) as HTMLElement;
    const input = row.querySelector('textarea')!;
    input.value = value;
    list.append(row);
    return input;
  };
  add.addEventListener('click', () => {
    const input = appendRow('');
    numberRows();
    input.focus();
    onChange();
  });
  list.addEventListener('click', (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest('[data-remove-source]');
    const row = button?.closest('[data-source-row]');
    const neighbor = row?.nextElementSibling ?? row?.previousElementSibling;
    if (!row || !neighbor) return;
    row.remove();
    numberRows();
    neighbor.querySelector('textarea')!.focus();
    onChange();
  });
  list.addEventListener('input', onChange);

  return {
    name,
    read: () =>
      [...list.querySelectorAll('textarea')].map((input) => input.value),
    fill: (values: string[]) => {
      list.replaceChildren();
      (values.length ? values : ['']).forEach(appendRow);
      numberRows();
    },
  };
};
