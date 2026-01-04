import { ethers } from 'ethers';
import { prisma } from './prisma';
import { Payment, PaymentMethod, PaymentStatus, Network } from '@/types';

// USDT ERC20 ABI (简化版，只包含需要的函数)
const USDT_ERC20_ABI = [
  'function balanceOf(address account) view returns (uint256)',
  'function transfer(address to, uint256 amount) returns (bool)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
];

// Tron Web API
const TRON_API_BASE = 'https://api.trongrid.io';

export class USDTPaymentService {
  private static readonly ETHEREUM_RPC_URL = process.env.ETHEREUM_RPC_URL!;
  private static readonly ETHEREUM_PRIVATE_KEY = process.env.ETHEREUM_PRIVATE_KEY!;
  private static readonly USDT_ERC20_CONTRACT_ADDRESS = process.env.USDT_ERC20_CONTRACT_ADDRESS!;
  
  private static readonly TRON_RPC_URL = process.env.TRON_RPC_URL!;
  private static readonly TRON_PRIVATE_KEY = process.env.TRON_PRIVATE_KEY!;
  private static readonly USDT_TRC20_CONTRACT_ADDRESS = process.env.USDT_TRC20_CONTRACT_ADDRESS!;
  
  private static readonly PAYMENT_TIMEOUT_MINUTES = Number(process.env.PAYMENT_TIMEOUT_MINUTES || 30);
  private static readonly MIN_CONFIRMATIONS = Number(process.env.MIN_CONFIRMATIONS || 2);

  // 获取或创建支付记录
  static async createPayment(
    orderId: string,
    userId: string,
    amount: number,
    paymentMethod: PaymentMethod
  ): Promise<Payment> {
    const network = paymentMethod === PaymentMethod.USDT_ERC20 ? Network.ETHEREUM : Network.TRON;
    const toAddress = paymentMethod === PaymentMethod.USDT_ERC20 
      ? this.getEthereumAddress()
      : this.getTronAddress();

    // 设置超时时间
    const timeoutAt = new Date();
    timeoutAt.setMinutes(timeoutAt.getMinutes() + this.PAYMENT_TIMEOUT_MINUTES);

    const payment = await prisma.payment.create({
      data: {
        orderId,
        userId,
        amount,
        currency: 'USDT',
        status: PaymentStatus.PENDING,
        paymentMethod,
        network,
        toAddress,
        timeoutAt,
      },
      include: {
        order: true,
        user: true,
      },
    });

    return payment;
  }

  // 获取支付信息（用于前端显示）
  static async getPaymentInfo(paymentId: string): Promise<Payment | null> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: {
        order: true,
        user: true,
      },
    });

    return payment;
  }

  // 检查支付状态
  static async checkPaymentStatus(paymentId: string): Promise<Payment> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    // 如果支付已完成或已确认，直接返回
    if (payment.status === PaymentStatus.COMPLETED || payment.status === PaymentStatus.CONFIRMED) {
      return payment;
    }

    // 检查是否超时
    if (payment.timeoutAt && new Date() > payment.timeoutAt) {
      return await prisma.payment.update({
        where: { id: paymentId },
        data: { status: PaymentStatus.TIMEOUT },
      });
    }

    // 根据网络检查交易
    if (payment.network === Network.ETHEREUM) {
      return await this.checkEthereumPayment(payment);
    } else if (payment.network === Network.TRON) {
      return await this.checkTronPayment(payment);
    }

    return payment;
  }

  // 检查以太坊USDT支付
  private static async checkEthereumPayment(payment: Payment): Promise<Payment> {
    if (!payment.transactionHash) {
      return payment;
    }

    try {
      const provider = new ethers.JsonRpcProvider(this.ETHEREUM_RPC_URL);
      const contract = new ethers.Contract(
        this.USDT_ERC20_CONTRACT_ADDRESS,
        USDT_ERC20_ABI,
        provider
      );

      // 获取交易详情
      const tx = await provider.getTransaction(payment.transactionHash);
      if (!tx) {
        return payment;
      }

      // 获取交易收据
      const receipt = await provider.getTransactionReceipt(payment.transactionHash);
      if (!receipt || receipt.status === 0) {
        return payment;
      }

      // 解析转账事件
      const transferEvent = receipt.logs.find(log => {
        try {
          const parsed = contract.interface.parseLog(log);
          return parsed.name === 'Transfer';
        } catch {
          return false;
        }
      });

      if (!transferEvent) {
        return payment;
      }

      const parsed = contract.interface.parseLog(transferEvent);
      const [from, to, amount] = parsed.args;

      // 验证交易信息
      if (
        to.toLowerCase() === payment.toAddress.toLowerCase() &&
        Number(ethers.formatUnits(amount, 6)) === payment.amount && // USDT使用6位小数
        from.toLowerCase() === (payment.fromAddress || '').toLowerCase()
      ) {
        const currentBlock = await provider.getBlockNumber();
        const confirmations = currentBlock - Number(receipt.blockNumber);

        const updateData: any = {
          blockNumber: receipt.blockNumber,
          confirmations,
        };

        if (confirmations >= this.MIN_CONFIRMATIONS) {
          updateData.status = PaymentStatus.CONFIRMED;
          updateData.confirmedAt = new Date();
          updateData.gasUsed = receipt.gasUsed.toString();
          updateData.gasPrice = tx.gasPrice?.toString();
        } else {
          updateData.status = PaymentStatus.PROCESSING;
        }

        return await prisma.payment.update({
          where: { id: payment.id },
          data: updateData,
        });
      }
    } catch (error) {
      console.error('Error checking Ethereum payment:', error);
    }

    return payment;
  }

  // 检查波场USDT支付
  private static async checkTronPayment(payment: Payment): Promise<Payment> {
    if (!payment.transactionHash) {
      return payment;
    }

    try {
      // 获取交易信息
      const txResponse = await fetch(`${TRON_API_BASE}/wallet/gettransactionbyid?value=${payment.transactionHash}`);
      const txData = await txResponse.json();

      if (!txData.result || !txData.transaction) {
        return payment;
      }

      // 获取交易结果
      const resultResponse = await fetch(`${TRON_API_BASE}/wallet/gettransactionreceiptbyid?value=${payment.transactionHash}`);
      const resultData = await resultResponse.json();

      if (!resultData.result || resultData.result !== 'SUCCESS') {
        return payment;
      }

      // 解析TRC20转账
      const contract = txData.transaction.raw_data.contract[0];
      if (contract.type !== 'TriggerSmartContract') {
        return payment;
      }

      const parameter = contract.parameter.value;
      const functionSelector = parameter.data.substring(0, 8);

      // transfer函数的selector
      const TRANSFER_SELECTOR = 'a9059cbb';
      if (functionSelector !== TRANSFER_SELECTOR) {
        return payment;
      }

      // 解析参数
      const to = '41' + parameter.data.substring(32, 72).substring(24);
      const toAddress = this.tronHexToAddress(to);
      const amount = parseInt(parameter.data.substring(72, 136), 16) / 1000000; // USDT TRC20使用6位小数

      const ownerAddress = this.tronHexToAddress(parameter.owner_address);

      // 验证交易信息
      if (
        toAddress === payment.toAddress &&
        amount === payment.amount &&
        ownerAddress === (payment.fromAddress || '')
      ) {
        const currentBlockResponse = await fetch(`${TRON_API_BASE}/wallet/getnowblock`);
        const currentBlock = await currentBlockResponse.json();
        const confirmations = currentBlock.block_header.raw_data.number - Number(resultData.blockNumber);

        const updateData: any = {
          blockNumber: BigInt(resultData.blockNumber),
          confirmations,
        };

        if (confirmations >= this.MIN_CONFIRMATIONS) {
          updateData.status = PaymentStatus.CONFIRMED;
          updateData.confirmedAt = new Date();
        } else {
          updateData.status = PaymentStatus.PROCESSING;
        }

        return await prisma.payment.update({
          where: { id: payment.id },
          data: updateData,
        });
      }
    } catch (error) {
      console.error('Error checking Tron payment:', error);
    }

    return payment;
  }

  // 手动添加交易哈希（用户支付后）
  static async addTransactionHash(
    paymentId: string,
    transactionHash: string,
    fromAddress: string
  ): Promise<Payment> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== PaymentStatus.PENDING) {
      throw new Error('Payment is not pending');
    }

    // 验证交易哈希格式
    if (payment.network === Network.ETHEREUM) {
      if (!transactionHash.startsWith('0x') || transactionHash.length !== 66) {
        throw new Error('Invalid Ethereum transaction hash');
      }
    } else if (payment.network === Network.TRON) {
      if (!transactionHash.match(/^[a-f0-9]{64}$/i)) {
        throw new Error('Invalid Tron transaction hash');
      }
    }

    const updatedPayment = await prisma.payment.update({
      where: { id: paymentId },
      data: {
        transactionHash,
        fromAddress,
      },
    });

    // 立即检查支付状态
    return await this.checkPaymentStatus(paymentId);
  }

  // 获取以太坊收款地址
  private static getEthereumAddress(): string {
    const wallet = new ethers.Wallet(this.ETHEREUM_PRIVATE_KEY);
    return wallet.address;
  }

  // 获取波场收款地址
  private static getTronAddress(): string {
    // 这里需要根据Tron的private key生成地址
    // 简化实现，实际应用中需要使用TronWeb
    return this.USDT_TRC20_CONTRACT_ADDRESS;
  }

  // Tron hex地址转base58地址
  private static tronHexToAddress(hex: string): string {
    // 简化实现，实际应用中需要使用TronWeb
    return hex;
  }

  // 获取收款地址信息
  static getRecipientAddresses() {
    return {
      ethereum: this.getEthereumAddress(),
      tron: this.getTronAddress(),
    };
  }

  // 获取USDT合约地址
  static getContractAddresses() {
    return {
      ethereum: this.USDT_ERC20_CONTRACT_ADDRESS,
      tron: this.USDT_TRC20_CONTRACT_ADDRESS,
    };
  }

  // 批量检查待处理的支付
  static async checkPendingPayments(): Promise<Payment[]> {
    const pendingPayments = await prisma.payment.findMany({
      where: {
        status: PaymentStatus.PENDING,
        OR: [
          { timeoutAt: null },
          { timeoutAt: { gt: new Date() } },
        ],
      },
    });

    const updatedPayments = [];
    for (const payment of pendingPayments) {
      const updated = await this.checkPaymentStatus(payment.id);
      updatedPayments.push(updated);
    }

    return updatedPayments;
  }

  // 确认支付并更新订单状态
  static async confirmPayment(paymentId: string): Promise<void> {
    const payment = await prisma.payment.findUnique({
      where: { id: paymentId },
      include: { order: true },
    });

    if (!payment) {
      throw new Error('Payment not found');
    }

    if (payment.status !== PaymentStatus.CONFIRMED) {
      throw new Error('Payment is not confirmed');
    }

    // 更新支付状态为已完成
    await prisma.payment.update({
      where: { id: paymentId },
      data: { status: PaymentStatus.COMPLETED },
    });

    // 更新订单状态为已支付
    await prisma.order.update({
      where: { id: payment.orderId },
      data: { status: 'PAID' },
    });

    // 减少商品库存
    await this.updateProductStock(payment.orderId);
  }

  // 更新商品库存
  private static async updateProductStock(orderId: string) {
    const orderItems = await prisma.orderItem.findMany({
      where: { orderId },
    });

    for (const item of orderItems) {
      await prisma.product.update({
        where: { id: item.productId },
        data: {
          stock: {
            decrement: item.quantity,
          },
        },
      });

      // 记录库存变动
      await prisma.stockLog.create({
        data: {
          productId: item.productId,
          quantity: -item.quantity,
          type: 'OUTBOUND',
          reason: 'Order fulfillment',
          orderId,
        },
      });
    }
  }
}