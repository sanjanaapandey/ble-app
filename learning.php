<?php


              $params=array(); 
		      $options=array("Scrollable" => SQLSRV_CURSOR_KEYSET);
              $response  = array();
              $programme_array = array();
              include("config.php");


              if(isset($_POST['CustomerID'])) {

  			 
			  $CustomerID = $_POST['CustomerID'];
		
				  	$sqlcheckquery5 = "SELECT * from EastmenCustomer  
				where ID = '$CustomerID'  ";
	            $sqlcheck5 = sqlsrv_query($con,$sqlcheckquery5,$params, $options );
				   $sqlrow5 = sqlsrv_fetch_array($sqlcheck5);
				  $isVerify=$sqlrow5['isVerify'];
				  if($isVerify ==1)
				  {
					  $isUserValid =TRUE;
					  $isUserValid = (bool)$isUserValid;
					  }
				  else
				  {
					  $isUserValid =FALSE;
					  $isUserValid = (bool)$isUserValid;
				  
				  }

				$sqlcheckquery = "SELECT top 1  ProductType , ID ,ProductName from EastmenProduct  
				where CustomerID = '$CustomerID'  and sequence = 'Default' ";
	            $sqlcheck = sqlsrv_query($con,$sqlcheckquery,$params, $options );
				   $sqlrow = sqlsrv_fetch_array($sqlcheck);
				   $IOTID=$sqlrow['ID'];
				  $IOTID = (string)$IOTID; 
				   //$IMEI=$sqlrow['IMEI'];
				   $ProductType=$sqlrow['ProductType'];
				  $ProductName=$sqlrow['ProductName'];
                   $code = "NO Product Register";
				  
				  $sqlcheckquery1 = "SELECT  top 1 * from EastmenIotRegister where CustomerProductID  = '$IOTID'";
	            $sqlcheck1 = sqlsrv_query($con,$sqlcheckquery1,$params, $options );
				   $sqlrow1 = sqlsrv_fetch_array($sqlcheck1);
				  
				  
				  $IMEI=$sqlrow1['IMEI'];
				  $code1 = "NO IOT Register";
				  

					

					

					 if(sqlsrv_num_rows($sqlcheck)<=0)
                        {
  
			      
		                 array_push($response,array("success"=>"0","status"=>$code,"CtaText"=>"ADD Device","Message"=>"you don't have any product","ProductName"=>"Welcome,\nEastmanOne Customer","isUserValid"=>$isUserValid));

                         echo json_encode($response);
				
			            }
				  
				  
				   elseif(sqlsrv_num_rows($sqlcheck1)<=0)
                        {
  
			      
		                 array_push($response,array("success"=>"0","status"=>$code1,"CtaText"=>"ADD IOT","Message"=>"you don't have any IOT","ProductName"=>$ProductName,"CustomerProductID"=>$IOTID,"isUserValid"=>$isUserValid));

                         echo json_encode($response);
				
			            }




  elseif($ProductType == 'GTI') {
					  
					  
					    $sqlcheckquery2 = "
                SELECT top 1 

                 Case when EI.phase ='GTI_1_3' then (EI.INATPW)  
			  when EI.phase = 'GTI_Abore_1phase' then (EI.TTGRDPW)
			  when EI.phase= 'GTI_Abore_3phase' then (EI.INATPW/1000)
			  when EI.phase= 'ThinkPower_1_3' then EI.INATPW
			   else 0 end as SolarPower, EI.GRIDVOLTA  as GridA ,EI.GRIDVOLTB  as GridB ,EI.GRIDVOLTC  as GridC ,
                TODYGEN as TodayGeneration,CUMGEN as CummulativeGeneration,
			    DCVOLT1 as SolarVoltageA, DCVOLT2 as SolarVoltageB,DCVOLT3 as SolarVoltageC,DCVOLT4 as SolarVoltageD,
				isnull(ER.Description,'NOFAULT') as Fault, GRIDCURRA as GridCurrentA ,
				GRIDCURRB as  GridCurrentB,GRIDCURRC as GridCurrentC ,
			  isnull(EL.SSID,'') as OPERATOR ,isnull(EL.SIGNAL,'') as SIGNAL,
			  convert(varchar(19),EI.server_datetime,121) as server1 , OTATPW as gridoutputpower, EP.RmuStatus,
			  systemType ,DCCURR1 as solarcurrent1, DCCURR2 as solarcurrent2,DCCURR3  as solarcurrent3,
			  DCCURR4 as solarcurrent4 ,DCP1 as SolarPower1,DCP2 as SolarPower2,DCP3 as SolarPower3,DCP4 as SolarPower4,
			  Case when EI.phase ='GTI_1_3' then (OTATPW)  
			  when EI.phase = 'GTI_Abore_1phase' then (TTGRDPW)
			  when EI.phase= 'GTI_Abore_3phase' then (TTATPW/1000)
			   when EI.phase= 'ThinkPower_1_3' then OTATPW else 0 end as gridpower,

			    Case when EI.phase ='GTI_1_3' then (LODTTPW)  
			  when EI.phase = 'GTI_Abore_1phase' then (TTGRDPW)
			  when EI.phase= 'GTI_Abore_3phase' then (TTATPW/1000)
			   when EI.phase= 'ThinkPower_1_3' then OTATPW else 0 end as outputpower,
			  EI.phase , isnull(EOT.lat,'') as lat , isnull(EOT.long,'') as long,
			  isnull(EOT.address,'') as address
			  
			    from EastmenAllGTIInverterData EI  
				LEFT JOIN GTIFaultMaster ER
                ON EI.FAULT = ER.Faultid and EI.phase = ER.phase
				left join EastmenIotRegister EOT ON EOT.IMEI = EI.MAC
				 left join eastmenProduct EP ON EP.ID = EOT.CustomerProductID
				LEFT JOIN EastmenGTILAlloggerData EL on EL.MAC = EI.MAC
				where EI.MAC = '$IMEI'  
				 and EI.server_datetime > DATEADD(month, -1, dbo.CurrentLocalTime()) 
				 and cast(EI.server_datetime as date) >= OperatingDate
				 and TODYGEN <100
				 order by EI.id desc 
				 ";
	            $sqlcheck2 = sqlsrv_query($con,$sqlcheckquery2,$params, $options );
				   $sqlrow2 = sqlsrv_fetch_array($sqlcheck2);
					  
					   if(sqlsrv_num_rows($sqlcheck2)>0)
                        {

                        	$lat=$sqlrow2['lat'];
						   $long=$sqlrow2['long'];
						    $address=$sqlrow2['address'];
						  
						$gridoutputpower='Grid,'.$sqlrow2['gridpower'].' kW';
						$outputpower=$sqlrow2['outputpower'].' kW';
				     $SolarPower=$sqlrow2['SolarPower'].' kw';
					  $GridA=$sqlrow2['GridA'].' V';
						   $GridB=$sqlrow2['GridB'].' V';
						   $GridC=$sqlrow2['GridC'].' V';
						   
						    $SolarVoltageA=$sqlrow2['SolarVoltageA'].' V';
						    $SolarVoltageB=$sqlrow2['SolarVoltageB'].' V';
						    $SolarVoltageC=$sqlrow2['SolarVoltageC'].' V';
						    $SolarVoltageD=$sqlrow2['SolarVoltageD'].' V';
						   $systemType=$sqlrow2['systemType'];
						    $GridCurrentA=$sqlrow2['GridCurrentA'].' A';
						   $GridCurrentB=$sqlrow2['GridCurrentB'].' A';
						   $GridCurrentC=$sqlrow2['GridCurrentC'].' A';
						   $RmuStatus=$sqlrow2['RmuStatus'];
						   $gridpower=$sqlrow2['gridpower'];


						   $solarcurrent1=$sqlrow2['solarcurrent1'].' A';
						   $solarcurrent2=$sqlrow2['solarcurrent2'].' A';
						   $solarcurrent3=$sqlrow2['solarcurrent3'].' A';
						   $solarcurrent4=$sqlrow2['solarcurrent4'].' A';

						    $SolarPower1=$sqlrow2['SolarPower1'];
						   $SolarPower2=$sqlrow2['SolarPower2'];
						   $SolarPower3=$sqlrow2['SolarPower3'];
						   $SolarPower4=$sqlrow2['SolarPower4'];


						   
					$Grid = 'A '.$GridA.','.'B '.$GridB.','.'C '.$GridC;
			$SolarVoltage = 'PV1 '.$SolarVoltageA.','.'PV2 '.$SolarVoltageB.','.'PV3 '.$SolarVoltageC.','.'PV4 '.$SolarVoltageD;
						   
						   $GridCurrent = 'A '.$GridCurrentA.','.'B '.$GridCurrentB.','.'C '.$GridCurrentC;
						  
				
					  $TodayGeneration=$sqlrow2['TodayGeneration'].' kWh';
					  $CummulativeGeneration=$sqlrow2['CummulativeGeneration'].' kWh';
					
				
					  $Fault=$sqlrow2['Fault'];
					   $OPERATOR=$sqlrow2['OPERATOR'];
					  $SIGNAL=$sqlrow2['SIGNAL'];
						 
						   $server1=$sqlrow2['server1'];
						    $SIGNAL = (string)$SIGNAL;
						    
						     
$programme_array[] = array(
    'title' => 'Grid Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/grid_voltage.png',
    'value' => ['A: '.$GridA,'B: '.$GridB,'C: '.$GridC]
);

$programme_array[] = array(
    'title' => 'Grid Current',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/grid_voltage.png',
    'value' => ['A: '.$GridCurrentA,'B: '.$GridCurrentB,'C: '.$GridCurrentC]
);

$programme_array[] = array(
    'title' => 'Grid Power',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/grid_voltage.png',
    'value' => [$gridpower.' kw']
);

$programme_array[] = array(
    'title' => 'Fault',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/fault.png',
    'value' => [$Fault]
);

$programme_array[] = array(
    'title' => 'Solar Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => ['PV1: '.$SolarVoltageA,'PV2: '.$SolarVoltageB,'PV3: '.$SolarVoltageC,'PV4: '.$SolarVoltageD]
);

$programme_array[] = array(
    'title' => 'Solar Current',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => ['PV1: '.$solarcurrent1,'PV2: '.$solarcurrent2,'PV3: '.$solarcurrent3,'PV4: '.$solarcurrent4]
);
$programme_array[] = array(
    'title' => 'Solar Power',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => ['PV1: '.$SolarPower1.' kw','PV2: '.$SolarPower2.' kw','PV3: '.$SolarPower3.' kw','PV4: '.$SolarPower4.' kw']
);

	

						  #  $programme_json = json_encode($programme_array, true);

						   				  
						   
						
							   
							   array_push($response,array("success"=>"1","SolarPower" =>$SolarPower,"GridA" =>$GridA,"GridB" =>$GridB,"GridC" =>$GridC,"TodayGeneration"=>$TodayGeneration,"CummulativeGeneration"=>$CummulativeGeneration,"SolarVoltageA"=>$SolarVoltageA,"SolarVoltageB"=>$SolarVoltageB,"SolarVoltageC" =>$SolarVoltageC,"GridCurrentA"=>$GridCurrentA,"GridCurrentB" =>$GridCurrentB,"GridCurrentC"=>$GridCurrentC,"Fault"=>$Fault,"OPERATOR"=>$OPERATOR,"SIGNAL"=>$SIGNAL,"ProductName"=>$ProductName,
"CustomerProductID"=>$IOTID,"LastUpdated"=>$server1,"ProductType"=>$ProductType,"Grid"=>$Grid,"SolarVoltage"=>$SolarVoltage,"GridCurrent"=>$GridCurrent,"Gridoutputpower"=>$gridoutputpower,"RmuStatus"=>$RmuStatus,"systemType"=>$systemType,"outputpower"=>$outputpower,"powerSummary"=>$programme_array,"lat"=>$lat,"long"=>$long,"address"=>$address));
							   
						   
						 

					  
					   } 
					  
					   else
					  {

         $sqlcheckquery8 = "
                 SELECT EP.RmuStatus,
			  systemType, isnull(EOT.lat,'') as lat , isnull(EOT.long,'') as long,
			  isnull(EOT.address,'') as address
               
				from  EastmenIotRegister EOT
				 left join eastmenProduct EP ON EP.ID = EOT.CustomerProductID
				
				where EOT.IMEI = '$IMEI'  ";
	            $sqlcheck8 = sqlsrv_query($con,$sqlcheckquery8,$params, $options );
				   $sqlrow8 = sqlsrv_fetch_array($sqlcheck8);


					  	 $systemType=$sqlrow8['systemType'];
					  	 $lat=$sqlrow8['lat'];
						   $long=$sqlrow8['long'];
						    $address=$sqlrow8['address'];
					  	 #$systemType='test';
						  $gridoutputpower='Grid,'.'0'.' kW';
						      //$SolarPower=$sqlrow2['SolarPower'].' kw';
						   $SolarPower='0'.' kW';
						      $outputpower='0'.' kW';
					  $GridA='0'.' V';
						   $GridB='0'.' V';
						   $GridC='0'.' V';
						   
						    $SolarVoltageA='0'.' V';
						    $SolarVoltageB='0'.' V';
						    $SolarVoltageC='0'.' V';
						    $SolarVoltageD='0'.' V';
						   
						    $GridCurrentA='0'.' A';
						   $GridCurrentB='0'.' A';
						   $GridCurrentC='0'.' A';
						   $Grid = 'A '.$GridA.','.'B '.$GridB.','.'C '.$GridC;
						   $SolarVoltage = 'PV1 '.$SolarVoltageA.','.'PV2 '.$SolarVoltageB.','.'PV3 '.$SolarVoltageC.','.'PV4 '.$SolarVoltageD;
						   
						   $GridCurrent = 'A '.$GridCurrentA.','.'B '.$GridCurrentB.','.'C '.$GridCurrentC;
					
				$gridpower = '0';

				$solarcurrent1 = '0'.' A';
				$solarcurrent2 = '0'.' A';
				$solarcurrent3 = '0'.' A';
				$solarcurrent4 = '0'.' A';
				$SolarPower1 = '0';
				$SolarPower2 = '0';
				$SolarPower3 = '0';
				$SolarPower4 = '0';
					  $TodayGeneration='0'.' kWh';
					  $CummulativeGeneration='0'.' kWh';
					
				
					  $Fault='NOFAULT';
					    $OPERATOR='';
					  $SIGNAL='0';
						   $server1='';
						   
						   $RmuStatus='Offline';

$programme_array[] = array(
    'title' => 'Grid Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/grid_voltage.png',
    'value' => ['A: '.$GridA,'B: '.$GridB,'C: '.$GridC]
);

$programme_array[] = array(
    'title' => 'Grid Current',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/grid_voltage.png',
    'value' => ['A: '.$GridCurrentA,'B: '.$GridCurrentB,'C: '.$GridCurrentC]
);

$programme_array[] = array(
    'title' => 'Grid Power',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/grid_voltage.png',
    'value' => [$gridpower.' kw']
);


$programme_array[] = array(
    'title' => 'Fault',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/fault.png',
    'value' => [$Fault]
);

$programme_array[] = array(
    'title' => 'Solar Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => ['PV1: '.$SolarVoltageA,'PV2: '.$SolarVoltageB,'PV3: '.$SolarVoltageC,'PV4: '.$SolarVoltageD]
);

$programme_array[] = array(
    'title' => 'Solar Current',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => ['PV1: '.$solarcurrent1,'PV2: '.$solarcurrent2,'PV3: '.$solarcurrent3,'PV4: '.$solarcurrent4]
);
$programme_array[] = array(
    'title' => 'Solar Power',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => ['PV1: '.$SolarPower1.' kw','PV2: '.$SolarPower2.' kw','PV3: '.$SolarPower3.' kw','PV4: '.$SolarPower4.' kw']
);

						   
						  
				
				 array_push($response,array("success"=>"1","SolarPower" =>$SolarPower,"GridA" =>$GridA,"GridB" =>$GridB,"GridC" =>$GridC,"TodayGeneration"=>$TodayGeneration,"CummulativeGeneration"=>$CummulativeGeneration,"SolarVoltageA"=>$SolarVoltageA,"SolarVoltageB"=>$SolarVoltageB,"SolarVoltageC" =>$SolarVoltageC,"GridCurrentA"=>$GridCurrentA,"GridCurrentB" =>$GridCurrentB,"GridCurrentC"=>$GridCurrentC,"Fault"=>$Fault,"OPERATOR"=>$OPERATOR,"SIGNAL"=>$SIGNAL,"ProductName"=>$ProductName,
"CustomerProductID"=>$IOTID,"LastUpdated"=>$server1,"ProductType"=>$ProductType,"Grid"=>$Grid,"SolarVoltage"=>$SolarVoltage,"GridCurrent"=>$GridCurrent,"Gridoutputpower"=>$gridoutputpower,"RmuStatus"=>$RmuStatus,"systemType"=>$systemType,"outputpower"=>$outputpower,"powerSummary"=>$programme_array,"lat"=>$lat,"long"=>$long,"address"=>$address));
					  
					  }

                         echo json_encode($response);

	       
	  
	  					}
					 
				  else {
					  
					  
					    $sqlcheckquery2 = "
                SELECT top 1 EI.PPOW as SolarPower  , EI.ACINVOLT  as Grid , EI.LoadPer as OutputPower
               ,round(EI.BatteryBackup_Charging,2) as BatteryBackup_Charging , TOTENGR as TodayGeneration,CUMENGR as CummulativeGeneration,
			   ACINVOLT as InputVoltage,round(TimeToCharge,2) as TimeToCharge  , PVOLT as SolarVoltage, isnull(ER.Description,'NOFAULT') as Fault,     
			  isnull(EL.OPERATOR,'') as OPERATOR ,isnull(EL.SIGNAL,'') as SIGNAL  , BCURR,convert(varchar(19),EI.server_datetime,121) as server1 , BATTYP,INVMOD,ISGRID,FLOTCHAR , EI.FAULT,EP.RmuStatus,
			  systemType, case WHEN left(InvertName,2) ='SO' then 'SOLAR'
			  WHEN left(InvertName,2) ='SI' then 'SINO' ELSE '' END AS ModelName
			  , isnull(EOT.lat,'') as lat , isnull(EOT.long,'') as long,isnull(EOT.address,'') as address
                from EastmenInverterData EI  LEFT JOIN FaultMaster ER
                ON EI.FAULT = ER.ID
				left join EastmenIotRegister EOT ON EOT.IMEI = EI.IMEI
			    left join eastmenProduct EP ON EP.ID = EOT.CustomerProductID
				LEFT JOIN [EastmenInverterLoggerData] EL on EL.IMEI = EI.IMEI
				
				where EI.IMEI = '$IMEI'  
				 and EI.server_datetime > DATEADD(month, -1, dbo.CurrentLocalTime())
				  and cast(EI.server_datetime as date) >= OperatingDate
				  and TOTENGR <100
				 order by EI.id desc";
	            $sqlcheck2 = sqlsrv_query($con,$sqlcheckquery2,$params, $options );
				   $sqlrow2 = sqlsrv_fetch_array($sqlcheck2);
					  
					   if(sqlsrv_num_rows($sqlcheck2)>0)
                        {
						   
						   $systemType=$sqlrow2['systemType'];
						   $lat=$sqlrow2['lat'];
						   $long=$sqlrow2['long'];
						    $address=$sqlrow2['address'];
						    $ModelName=$sqlrow2['ModelName'];
						    $BATTYP=$sqlrow2['BATTYP'];
						   $INVMOD=$sqlrow2['INVMOD'];
						   $ISGRID=$sqlrow2['ISGRID'];
						   $FLOTCHAR=$sqlrow2['FLOTCHAR'];
						    $FAULT=$sqlrow2['FAULT'];
						   $OutputPower=$sqlrow2['OutputPower'];
						     $RmuStatus=$sqlrow2['RmuStatus'];
						  /* if($FLOTCHAR == 1)
						   {
						   $TimeToCharge='0.0'.' Hr:Min';
						   }
						   else 
						   {
						  $TimeToCharge = $sqlrow2['TimeToCharge'].' Hr:Min';
						   }*/
						   
						   
						   
						   if($BATTYP == 1)
						    {
							  $BATTYP1 = 'Tubular'; 
						    }
						   elseif($BATTYP == 2)
						   {
						   $BATTYP1 = 'Lithium'; 
						   }
						   elseif($BATTYP == 3)
						   {
						   $BATTYP1 = 'Flat'; 
						   }
						  
						   
						     if($INVMOD == 0)
						    {
							  $INVMOD1 = 'Narrow Mode'; 
						    }
						   elseif($INVMOD == 1)
						   {
						   $INVMOD1 = 'Wide Mode'; 
						   }
						   
						   
						   if($ISGRID == 0)
						   {
						   $ISGRID1 = 'Persent/Bypass'; 
						   }
						   elseif($ISGRID == 1)
						   {
						   $ISGRID1 = 'Persent/Disconnect'; 
						   }
					  elseif($ISGRID == 2)
						   {
						   $ISGRID1 = 'Absent'; 
						   }
					  else{
					   $ISGRID1 = '';
					  }
							   
							   
						   if($FAULT =='6' or $FAULT =='16')
						   {
						   $OutputPower =  '0';
						   }


						   
						  
				  
				  
				  $SolarPower=$sqlrow2['SolarPower'].' kw';
					  $Grid=$sqlrow2['Grid'].' V';
					  $OutputPower=$OutputPower.' %';
					  $BatteryBackup_Charging=$sqlrow2['BatteryBackup_Charging'];
					  $TodayGeneration=$sqlrow2['TodayGeneration'].' kWh';
					  $CummulativeGeneration=$sqlrow2['CummulativeGeneration'].' kWh';
					  $InputVoltage=$sqlrow2['InputVoltage'].' Volt';
					  $TimeToCharge=$sqlrow2['TimeToCharge'].' %';
					  $SolarVoltage=$sqlrow2['SolarVoltage'].' Volt';
					  $Fault=$sqlrow2['Fault'];
					   $OPERATOR=$sqlrow2['OPERATOR'];
					  $SIGNAL=$sqlrow2['SIGNAL'];
						   $BCURR=$sqlrow2['BCURR'];
						   $server1=$sqlrow2['server1'];
						    $SIGNAL = (string)$SIGNAL;
					       if($FAULT =='1')
						   {
						   $BatteryBackup_Charging = '1'.' %';
						   }
						   
						  
						   else
						   {
							   $BatteryBackup_Charging =$BatteryBackup_Charging.' %';
						   
						   }




	




					  
					  if( $BCURR >0 )
						   {


						   		$programme_array[] = array(
    'title' => 'Input Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/input_voltage_nongti.png',
    'value' => [$InputVoltage]
);

$programme_array[] = array(
    'title' => 'Charging percentage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/charging_percentage.png',
    'value' => [$TimeToCharge]
);
$programme_array[] = array(
    'title' => 'Solar Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => [$SolarVoltage]
);
$programme_array[] = array(
    'title' => 'Fault',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/fault.png',
    'value' => [$Fault]
);

					  
							   array_push($response,array("success"=>"1","SolarPower" =>$SolarPower,"Grid" =>$Grid,"OutputPower" =>$OutputPower,"TodayGeneration" =>$TodayGeneration,"CummulativeGeneration" =>$CummulativeGeneration,"InputVoltage" =>$InputVoltage,"TimeToCharge" =>$TimeToCharge,"SolarVoltage" =>$SolarVoltage,"Fault" =>$Fault,"OPERATOR"=>$OPERATOR,"SIGNAL"=>$SIGNAL,"ProductName"=>$ProductName,"CustomerProductID"=>$IOTID,"isUserValid"=>$isUserValid,"LastUpdated"=>$server1,"BATTERYTYPE"=>$BATTYP1,"INVERTERMODE"=>$INVMOD1,"ISGRID"=>$ISGRID1,"ProductType"=>$ProductType,"RmuStatus"=>$RmuStatus,"systemType"=>$systemType,"ModelName"=>$ModelName,"powerSummary"=>$programme_array,"lat"=>$lat,"long"=>$long,"address"=>$address));
							   
						   }
						   else
						   {


						   	$programme_array[] = array(
    'title' => 'Input Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/input_voltage_nongti.png',
    'value' => [$InputVoltage]
);

$programme_array[] = array(
    'title' => 'Backup percentage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/charging_percentage.png',
    'value' => [$BatteryBackup_Charging]
);
$programme_array[] = array(
    'title' => 'Solar Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => [$SolarVoltage]
);
$programme_array[] = array(
    'title' => 'Fault',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/fault.png',
    'value' => [$Fault]
);
						   
						   array_push($response,array("success"=>"1","SolarPower" =>$SolarPower,"Grid" =>$Grid,"OutputPower" =>$OutputPower,"BatteryBackup_Charging" =>$BatteryBackup_Charging,"TodayGeneration" =>$TodayGeneration,"CummulativeGeneration" =>$CummulativeGeneration,"InputVoltage" =>$InputVoltage,"SolarVoltage" =>$SolarVoltage,"Fault" =>$Fault,"OPERATOR"=>$OPERATOR,"SIGNAL"=>$SIGNAL,"ProductName"=>$ProductName,"CustomerProductID"=>$IOTID,"isUserValid"=>$isUserValid,"LastUpdated"=>$server1,"BATTERYTYPE"=>$BATTYP1,"INVERTERMODE"=>$INVMOD1,"ISGRID"=>$ISGRID1,"ProductType"=>$ProductType,"RmuStatus"=>$RmuStatus,"systemType"=>$systemType,"ModelName"=>$ModelName,"powerSummary"=>$programme_array,"lat"=>$lat,"long"=>$long,"address"=>$address));
						   }

					  
					   } 
					  
					   else
					  {


					  	$sqlcheckquery8 = "
                 SELECT EP.RmuStatus,
			  systemType, case WHEN left(InvertName,2) ='SO' then 'SOLAR'
			  WHEN left(InvertName,2) ='SI' then 'SINO' ELSE '' END AS ModelName
			  , isnull(EOT.lat,'') as lat , isnull(EOT.long,'') as long,isnull(EOT.address,'') as address
               
				from  EastmenIotRegister EOT
				 left join eastmenProduct EP ON EP.ID = EOT.CustomerProductID
				
				where EOT.IMEI = '$IMEI'  ";
	            $sqlcheck8 = sqlsrv_query($con,$sqlcheckquery8,$params, $options );
				   $sqlrow8 = sqlsrv_fetch_array($sqlcheck8);

				   $systemType=$sqlrow8['systemType'];
				    $ModelName=$sqlrow8['ModelName'];
				    $lat=$sqlrow8['lat'];
						   $long=$sqlrow8['long'];
						   $address=$sqlrow8['address'];



	



						  $RmuStatus='Offline';
					 $SolarPower='0'.' kw';
					 $Grid='0'.' V';
					  $OutputPower='0'.' %';
					  $BatteryBackup_Charging='0.0'.' %';
					  $TodayGeneration='0'.' kWh';
					  $CummulativeGeneration='0'.' kWh';
					  $InputVoltage='0'.' Volt';
					  $TimeToCharge='0.0'.' %';
					  $SolarVoltage='0'.' Volt';
					  $Fault='NOFAULT';
					   $OPERATOR='';
					  $SIGNAL='0';
						   $server1='';


						   $programme_array[] = array(
    'title' => 'Input Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/input_voltage_nongti.png',
    'value' => [$InputVoltage]
);

$programme_array[] = array(
    'title' => 'Backup percentage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/charging_percentage.png',
    'value' => [$BatteryBackup_Charging]
);
$programme_array[] = array(
    'title' => 'Solar Voltage',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/solar_voltage.png',
    'value' => [$SolarVoltage]
);
$programme_array[] = array(
    'title' => 'Fault',
    'image' => 'http://eastmanone.com/eastmen_api/category_images/fault.png',
    'value' => [$Fault]
);
					  
				  array_push($response,array("success"=>"1","SolarPower" =>$SolarPower,"Grid" =>$Grid,"OutputPower" =>$OutputPower,"BatteryBackup_Charging" =>$BatteryBackup_Charging,"TodayGeneration" =>$TodayGeneration,"CummulativeGeneration" =>$CummulativeGeneration,"InputVoltage" =>$InputVoltage,"SolarVoltage" =>$SolarVoltage,"Fault" =>$Fault,"OPERATOR"=>$OPERATOR,"SIGNAL"=>$SIGNAL,"ProductName"=>$ProductName,"CustomerProductID"=>$IOTID,"isUserValid"=>$isUserValid,"LastUpdated"=>$server1,"BATTERYTYPE"=>"","INVERTERMODE"=>"","ISGRID"=>"","ProductType"=>$ProductType,"RmuStatus"=>$RmuStatus,"systemType"=>"$systemType","ModelName"=>$ModelName,"lat"=>$lat,"long"=>$long,"powerSummary"=>$programme_array,"address"=>$address));
					  
					  }

                         echo json_encode($response);

	       
	  
	  					}

}

 else {
	      $code = "Invalid Request"; 
		  array_push($response,array("success"=>"0","status"=>$code));

        echo json_encode($response);
	  
	  }




sqlsrv_close($con);
 ?>