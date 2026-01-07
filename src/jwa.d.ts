declare module 'jwa' {
  interface JWA {
    sign(input: string, secretOrKey: string): string;
    verify(input: string, signature: string, secretOrKey: string): boolean;
  }
  
  function jwa(algorithm: string): JWA;
  export = jwa;
}

