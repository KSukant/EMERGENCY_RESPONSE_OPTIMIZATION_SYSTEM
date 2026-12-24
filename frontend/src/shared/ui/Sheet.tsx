import { Modal, type ModalProps } from './Modal';

export const Sheet = (props: ModalProps) => (
  <Modal
    {...props}
    placement="mx-auto mt-auto mb-0 w-full max-w-lg rounded-t-[14px]"
  />
);
