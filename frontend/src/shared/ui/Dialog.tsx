import { Modal, type ModalProps } from './Modal';

export const Dialog = (props: ModalProps) => (
  <Modal {...props} placement="m-auto w-[min(26rem,calc(100%-2rem))] rounded-[14px]" />
);
