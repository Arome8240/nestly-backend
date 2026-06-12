import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as StellarSdk from '@stellar/stellar-sdk';

@Injectable()
export class StellarService {
  private readonly logger = new Logger(StellarService.name);
  private server: StellarSdk.Horizon.Server;
  private network: string;
  private networkPassphrase: string;

  constructor(private config: ConfigService) {
    const horizonUrl = this.config.get<string>('stellar.horizonUrl')!;
    this.network = this.config.get<string>('stellar.network')!;
    this.server = new StellarSdk.Horizon.Server(horizonUrl);
    this.networkPassphrase =
      this.network === 'mainnet'
        ? StellarSdk.Networks.PUBLIC
        : StellarSdk.Networks.TESTNET;
  }

  generateKeypair(): { publicKey: string; secretKey: string } {
    const keypair = StellarSdk.Keypair.random();
    return {
      publicKey: keypair.publicKey(),
      secretKey: keypair.secret(),
    };
  }

  async fundTestnetAccount(publicKey: string): Promise<void> {
    if (this.network !== 'testnet') return;
    try {
      const response = await fetch(
        `https://friendbot.stellar.org?addr=${encodeURIComponent(publicKey)}`,
      );
      if (!response.ok) throw new Error('Friendbot funding failed');
    } catch (err) {
      this.logger.warn(`Friendbot funding failed for ${publicKey}: ${err}`);
    }
  }

  async createAccountWithTrustlines(secretKey: string): Promise<void> {
    const keypair = StellarSdk.Keypair.fromSecret(secretKey);
    const account = await this.server.loadAccount(keypair.publicKey());

    const assets = this.getSupportedAssets();
    const builder = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    });

    for (const asset of assets) {
      builder.addOperation(
        StellarSdk.Operation.changeTrust({ asset, limit: '1000000' }),
      );
    }

    const tx = builder.setTimeout(30).build();
    tx.sign(keypair);
    await this.server.submitTransaction(tx);
  }

  async getBalances(
    publicKey: string,
  ): Promise<{ asset: string; balance: string }[]> {
    try {
      const account = await this.server.loadAccount(publicKey);
      return account.balances
        .filter((b): b is StellarSdk.Horizon.HorizonApi.BalanceLineAsset =>
          b.asset_type === 'credit_alphanum4' || b.asset_type === 'credit_alphanum12')
        .map((b) => ({ asset: b.asset_code, balance: b.balance }));
    } catch {
      return [];
    }
  }

  async sendPayment(
    senderSecretKey: string,
    destinationPublicKey: string,
    assetCode: string,
    amount: string,
    memo?: string,
  ): Promise<string> {
    const senderKeypair = StellarSdk.Keypair.fromSecret(senderSecretKey);
    const account = await this.server.loadAccount(senderKeypair.publicKey());
    const asset = this.getAsset(assetCode);

    const builder = new StellarSdk.TransactionBuilder(account, {
      fee: StellarSdk.BASE_FEE,
      networkPassphrase: this.networkPassphrase,
    }).addOperation(
      StellarSdk.Operation.payment({
        destination: destinationPublicKey,
        asset,
        amount,
      }),
    );

    if (memo) builder.addMemo(StellarSdk.Memo.text(memo));

    const tx = builder.setTimeout(30).build();
    tx.sign(senderKeypair);
    const result = await this.server.submitTransaction(tx);
    return result.hash;
  }

  private getSupportedAssets(): StellarSdk.Asset[] {
    return [
      this.getAsset('USDC'),
      this.getAsset('USDT'),
      this.getAsset('PYUSD'),
    ];
  }

  private getAsset(code: string): StellarSdk.Asset {
    const issuers: Record<string, string> = {
      USDC: this.config.get<string>('stellar.usdcIssuer') ?? '',
      USDT: this.config.get<string>('stellar.usdtIssuer') ?? '',
      PYUSD: this.config.get<string>('stellar.pyusdIssuer') ?? '',
    };
    return new StellarSdk.Asset(code, issuers[code]);
  }
}
