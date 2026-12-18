import {
  Column,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { CustomerOrmEntity } from '../../../../../../customers/infrastructure/adapters/outbound/persistence/entities/customer.orm-entity.js';
import type { OrderStatus } from '../../../../../domain/entities/order.entity.js';

@Entity({ name: 'orders' })
export class OrderOrmEntity {
  @PrimaryGeneratedColumn('uuid', { name: 'transaction_id' })
  transactionId: string;

  @Column({ name: 'product_id', type: 'uuid' })
  productId: string;

  @Column({ type: 'int' })
  quantity: number;

  @Column({ name: 'product_amount', type: 'decimal', precision: 12, scale: 2 })
  productAmount: string;

  @Column({ name: 'base_fee', type: 'decimal', precision: 12, scale: 2 })
  baseFee: string;

  @Column({ name: 'delivery_fee', type: 'decimal', precision: 12, scale: 2 })
  deliveryFee: string;

  @Column({ name: 'total_amount', type: 'decimal', precision: 12, scale: 2 })
  totalAmount: string;

  @Column({ type: 'varchar', length: 20 })
  status: OrderStatus;

  @Column({ type: 'varchar', length: 255 })
  name: string;

  @Column({ type: 'varchar', length: 100 })
  country: string;

  @Column({ type: 'varchar', length: 100 })
  city: string;

  @Column({ type: 'varchar', length: 500 })
  address: string;

  @Column({ type: 'varchar', length: 255 })
  email: string;

  @Column({ type: 'varchar', length: 30 })
  phone: string;

  @Column({
    name: 'payment_reference',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  paymentReference: string | null;

  @Column({
    name: 'external_transaction_id',
    type: 'varchar',
    length: 255,
    nullable: true,
  })
  externalTransactionId: string | null;

  @Column({
    name: 'idempotency_key',
    type: 'varchar',
    length: 255,
    unique: true,
    nullable: true,
  })
  idempotencyKey: string | null;

  @Column({ name: 'user_id', type: 'uuid', nullable: true })
  userId: string | null;

  @ManyToOne(() => CustomerOrmEntity, { nullable: true, onDelete: 'SET NULL' })
  @JoinColumn({ name: 'user_id' })
  customer?: CustomerOrmEntity | null;
}
