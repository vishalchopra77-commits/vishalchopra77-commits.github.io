(async () => {
  const config = window.marketConfig;
  if (config?.supabaseUrl && config.publishableKey) {
    try {
      const request = name => fetch(config.supabaseUrl + '/rest/v1/rpc/' + name, {
        method: 'POST',
        headers: {apikey: config.publishableKey, 'Content-Type': 'application/json'},
        body: '{}',
        signal: AbortSignal.timeout(4000)
      });
      let response = await request('market_catalogue_records');
      if (response.status === 404) response = await request('market_demo_display');
      if (response.ok) window.marketDemo.apply(await response.json());
    } catch {
      // The built-in catalogue also works when the database is unreachable.
    }
  }
  if (config?.supabaseUrl && config.publishableKey && document.querySelector('#filters #filter-title, #filters [name="mode"]')) {
    try {
      const params=new URLSearchParams({
        select:'id,title,mode,size,kind,condition,price,city,state,country,currency,time_zone,starts_at,closes_at,created_at,photo_path,specs',
        status:'eq.published',demo:'eq.false',order:'created_at.desc',limit:'100'
      });
      const response=await fetch(config.supabaseUrl+'/rest/v1/market_listings?'+params,{
        headers:{apikey:config.publishableKey},signal:AbortSignal.timeout(4000)
      });
      if(response.ok) window.publishedContainers=await response.json();
    } catch {
      // Preview catalogue remains available when live inventory is unreachable.
    }
  }
  for (const placeholder of document.querySelectorAll('[data-demo-script]')) {
    await new Promise(resolve => {
      const script = document.createElement('script');
      const url = new URL(placeholder.dataset.demoScript, location.origin);
      if (url.origin === location.origin) url.searchParams.set('demo', '1');
      script.src = url.href;
      script.onload = script.onerror = resolve;
      placeholder.replaceWith(script);
    });
  }
})();
